import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import type { Ingredient, PurchaseUnit, Recipe } from '../types'
import { useAppStore, type IngredientInput } from '../state/AppStore'
import { calculateRecipe } from '../lib/calculations'
import { formatBs, parseNumberInput, toInputValue } from '../lib/format'
import { createId } from '../lib/id'
import {
  unitDimension,
  unitsForDimension,
  UNIT_LABELS,
} from '../lib/units'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { IngredientFormModal } from '../components/IngredientFormModal'
import { IngredientPickerModal } from '../components/IngredientPickerModal'
import { ResultsPanel } from '../components/ResultsPanel'
import {
  AlertIcon,
  ArrowLeftIcon,
  BasketIcon,
  PlusIcon,
  TrashIcon,
} from '../components/icons'

interface DraftLine {
  id: string
  ingredientId: string | null
  name: string
  usedQuantity: string
  usedUnit: PurchaseUnit
  purchaseQuantitySnapshot: number
  purchaseUnitSnapshot: PurchaseUnit
  purchasePriceSnapshot: number
}

interface DraftAdditionalCost {
  id: string
  description: string
  amount: string
}

interface DraftRecipe {
  name: string
  yieldQuantity: string
  salePricePerUnit: string
  targetMarginPercent: string
  lines: DraftLine[]
  additionalCosts: DraftAdditionalCost[]
}

function toDraft(recipe: Recipe | null): DraftRecipe {
  if (!recipe) {
    return {
      name: '',
      yieldQuantity: '',
      salePricePerUnit: '',
      targetMarginPercent: '',
      lines: [],
      additionalCosts: [],
    }
  }
  return {
    name: recipe.name,
    yieldQuantity: toInputValue(recipe.yieldQuantity),
    salePricePerUnit: toInputValue(recipe.salePricePerUnit),
    targetMarginPercent: '',
    lines: recipe.ingredients.map((line) => ({
      id: line.id,
      ingredientId: line.ingredientId,
      name: line.name,
      usedQuantity: toInputValue(line.usedQuantity),
      usedUnit: line.usedUnit,
      purchaseQuantitySnapshot: line.purchaseQuantitySnapshot,
      purchaseUnitSnapshot: line.purchaseUnitSnapshot,
      purchasePriceSnapshot: line.purchasePriceSnapshot,
    })),
    additionalCosts: recipe.additionalCosts.map((cost) => ({
      id: cost.id,
      description: cost.description,
      amount: toInputValue(cost.amount),
    })),
  }
}

/** Convierte el borrador en receta; los campos vacíos quedan como NaN para la vista previa. */
function draftToRecipe(
  draft: DraftRecipe,
  base: Recipe | null,
): Recipe {
  return {
    id: base?.id ?? 'draft',
    name: draft.name,
    yieldQuantity: parseNumberInput(draft.yieldQuantity) ?? Number.NaN,
    salePricePerUnit:
      draft.salePricePerUnit.trim() === ''
        ? null
        : (parseNumberInput(draft.salePricePerUnit) ?? Number.NaN),
    ingredients: draft.lines.map((line) => ({
      id: line.id,
      ingredientId: line.ingredientId,
      name: line.name,
      usedQuantity: parseNumberInput(line.usedQuantity) ?? Number.NaN,
      usedUnit: line.usedUnit,
      purchaseQuantitySnapshot: line.purchaseQuantitySnapshot,
      purchaseUnitSnapshot: line.purchaseUnitSnapshot,
      purchasePriceSnapshot: line.purchasePriceSnapshot,
    })),
    additionalCosts: draft.additionalCosts.map((cost) => ({
      id: cost.id,
      description: cost.description,
      amount: parseNumberInput(cost.amount) ?? Number.NaN,
    })),
    createdAt: base?.createdAt ?? '',
    updatedAt: base?.updatedAt ?? '',
  }
}

function purchaseUnitForLine(
  line: DraftLine,
  catalog: Ingredient[],
): PurchaseUnit {
  const linked = line.ingredientId
    ? catalog.find((ingredient) => ingredient.id === line.ingredientId)
    : undefined
  return linked ? linked.purchaseUnit : line.purchaseUnitSnapshot
}

export function RecipeEditorPage() {
  const { id } = useParams()
  const { recipes } = useAppStore()

  if (id) {
    const recipe = recipes.find((item) => item.id === id)
    if (!recipe) {
      return (
        <div className="card mx-auto flex max-w-lg flex-col items-center px-6 py-12 text-center">
          <h1 className="text-3xl">Receta no encontrada</h1>
          <p className="mt-3 text-sm text-muted">
            La receta que buscas no existe o fue eliminada.
          </p>
          <Link to="/recetas" className="btn btn-primary mt-6">
            Volver a mis recetas
          </Link>
        </div>
      )
    }
    return <RecipeEditor key={recipe.id} initialRecipe={recipe} />
  }

  return <RecipeEditor key="nueva" initialRecipe={null} />
}

function RecipeEditor({ initialRecipe }: { initialRecipe: Recipe | null }) {
  const navigate = useNavigate()
  const {
    ingredients,
    addIngredient,
    saveRecipe,
    deleteRecipe,
  } = useAppStore()

  const [draft, setDraft] = useState<DraftRecipe>(() =>
    toDraft(initialRecipe),
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [showPicker, setShowPicker] = useState(false)
  const [showCreateIngredient, setShowCreateIngredient] = useState(false)
  const [showDeleteRecipe, setShowDeleteRecipe] = useState(false)

  const ingredientById = useMemo(() => {
    const map = new Map<string, Ingredient>()
    ingredients.forEach((ingredient) => map.set(ingredient.id, ingredient))
    return map
  }, [ingredients])

  const targetMarginParsed = parseNumberInput(draft.targetMarginPercent)
  const targetMarginValue =
    draft.targetMarginPercent.trim() === ''
      ? null
      : targetMarginParsed === null
        ? Number.NaN
        : targetMarginParsed
  const targetMarginLiveInvalid =
    draft.targetMarginPercent.trim() !== '' &&
    (targetMarginParsed === null ||
      targetMarginParsed < 0 ||
      targetMarginParsed >= 100)

  const calculation = useMemo(
    () =>
      calculateRecipe(
        draftToRecipe(draft, initialRecipe),
        ingredients,
        targetMarginValue,
      ),
    [draft, ingredients, initialRecipe, targetMarginValue],
  )

  const lineResults = new Map(
    calculation.lines.map((line) => [line.lineId, line]),
  )

  const clearErrors = (keys: string[]) => {
    setErrors((prev) => {
      if (!keys.some((key) => key in prev)) return prev
      const next = { ...prev }
      keys.forEach((key) => delete next[key])
      return next
    })
    setFormError(null)
  }

  const updateDraftField = (
    field: 'name' | 'yieldQuantity' | 'salePricePerUnit' | 'targetMarginPercent',
    value: string,
  ) => {
    setDraft((prev) => ({ ...prev, [field]: value }))
    clearErrors([field])
  }

  const updateLine = (lineId: string, patch: Partial<DraftLine>) => {
    setDraft((prev) => ({
      ...prev,
      lines: prev.lines.map((line) =>
        line.id === lineId ? { ...line, ...patch } : line,
      ),
    }))
    clearErrors([`line-name-${lineId}`, `line-qty-${lineId}`])
  }

  const removeLine = (lineId: string) => {
    setDraft((prev) => ({
      ...prev,
      lines: prev.lines.filter((line) => line.id !== lineId),
    }))
  }

  const appendCatalogLine = (ingredient: Ingredient) => {
    setDraft((prev) => ({
      ...prev,
      lines: [
        ...prev.lines,
        {
          id: createId(),
          ingredientId: ingredient.id,
          name: ingredient.name,
          usedQuantity: '1',
          usedUnit: ingredient.purchaseUnit,
          purchaseQuantitySnapshot: ingredient.purchaseQuantity,
          purchaseUnitSnapshot: ingredient.purchaseUnit,
          purchasePriceSnapshot: ingredient.purchasePrice,
        },
      ],
    }))
  }

  const handleCreateIngredient = (input: IngredientInput) => {
    const ingredient = addIngredient(input)
    appendCatalogLine(ingredient)
    setShowCreateIngredient(false)
  }

  const addAdditionalCost = () => {
    setDraft((prev) => ({
      ...prev,
      additionalCosts: [
        ...prev.additionalCosts,
        { id: createId(), description: '', amount: '' },
      ],
    }))
  }

  const updateAdditionalCost = (
    costId: string,
    patch: Partial<DraftAdditionalCost>,
  ) => {
    setDraft((prev) => ({
      ...prev,
      additionalCosts: prev.additionalCosts.map((cost) =>
        cost.id === costId ? { ...cost, ...patch } : cost,
      ),
    }))
    clearErrors([`add-desc-${costId}`, `add-amount-${costId}`])
  }

  const removeAdditionalCost = (costId: string) => {
    setDraft((prev) => ({
      ...prev,
      additionalCosts: prev.additionalCosts.filter((cost) => cost.id !== costId),
    }))
  }

  const validate = (): Record<string, string> => {
    const next: Record<string, string> = {}
    if (!draft.name.trim()) {
      next.name = 'Escribe un nombre para la receta.'
    }
    const yieldValue = parseNumberInput(draft.yieldQuantity)
    if (yieldValue === null || yieldValue <= 0) {
      next.yieldQuantity =
        'Indica cuántas unidades salen de la receta (mayor que cero).'
    }
    if (draft.salePricePerUnit.trim() !== '') {
      const sale = parseNumberInput(draft.salePricePerUnit)
      if (sale === null || sale < 0) {
        next.salePricePerUnit =
          'El precio de venta debe ser un número mayor o igual a cero.'
      }
    }
    if (draft.targetMarginPercent.trim() !== '') {
      if (
        targetMarginParsed === null ||
        targetMarginParsed < 0 ||
        targetMarginParsed >= 100
      ) {
        next.targetMarginPercent =
          'El margen objetivo debe ser mayor o igual a 0% y menor que 100%.'
      }
    }
    draft.lines.forEach((line) => {
      const linked = line.ingredientId
        ? ingredientById.get(line.ingredientId)
        : undefined
      if (!linked && !line.name.trim()) {
        next[`line-name-${line.id}`] =
          'Escribe el nombre del ingrediente.'
      }
      const quantity = parseNumberInput(line.usedQuantity)
      if (quantity === null || quantity <= 0) {
        next[`line-qty-${line.id}`] =
          'La cantidad utilizada debe ser mayor que cero.'
      }
    })
    draft.additionalCosts.forEach((cost) => {
      if (!cost.description.trim()) {
        next[`add-desc-${cost.id}`] = 'Describe este costo adicional.'
      }
      const amount = parseNumberInput(cost.amount)
      if (amount === null || amount < 0) {
        next[`add-amount-${cost.id}`] =
          'El importe debe ser un número mayor o igual a cero.'
      }
    })
    return next
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors = validate()
    const incompleteLines = calculation.lines.some(
      (line) => line.status !== 'ok',
    )
    const incompleteAdditional = draft.additionalCosts.some((cost) => {
      const amount = parseNumberInput(cost.amount)
      return (
        !cost.description.trim() || amount === null || amount < 0
      )
    })

    if (
      Object.keys(nextErrors).length > 0 ||
      incompleteLines ||
      incompleteAdditional
    ) {
      setErrors(nextErrors)
      setFormError(
        incompleteLines && Object.keys(nextErrors).length === 0
          ? 'Revisa los ingredientes: hay cantidades o unidades incompletas.'
          : 'Revisa los campos marcados antes de guardar.',
      )
      return
    }

    const now = new Date().toISOString()
    const recipe: Recipe = {
      id: initialRecipe?.id ?? createId(),
      name: draft.name.trim(),
      yieldQuantity: parseNumberInput(draft.yieldQuantity)!,
      salePricePerUnit:
        draft.salePricePerUnit.trim() === ''
          ? null
          : parseNumberInput(draft.salePricePerUnit)!,
      ingredients: draft.lines.map((line) => {
        const linked = line.ingredientId
          ? ingredientById.get(line.ingredientId)
          : undefined
        return {
          id: line.id,
          ingredientId: linked ? line.ingredientId : null,
          name: line.name.trim(),
          usedQuantity: parseNumberInput(line.usedQuantity)!,
          usedUnit: line.usedUnit,
          purchaseQuantitySnapshot: linked
            ? linked.purchaseQuantity
            : line.purchaseQuantitySnapshot,
          purchaseUnitSnapshot: linked
            ? linked.purchaseUnit
            : line.purchaseUnitSnapshot,
          purchasePriceSnapshot: linked
            ? linked.purchasePrice
            : line.purchasePriceSnapshot,
        }
      }),
      additionalCosts: draft.additionalCosts.map((cost) => ({
        id: cost.id,
        description: cost.description.trim(),
        amount: parseNumberInput(cost.amount)!,
      })),
      createdAt: initialRecipe?.createdAt ?? now,
      updatedAt: now,
    }

    saveRecipe(recipe)
    navigate('/recetas')
  }

  const handleDeleteRecipe = () => {
    if (!initialRecipe) return
    deleteRecipe(initialRecipe.id)
    navigate('/recetas')
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/recetas"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-caramel-500 hover:text-caramel-600"
        >
          <ArrowLeftIcon className="size-4" />
          Volver a mis recetas
        </Link>
        <p className="eyebrow mt-4">
          {initialRecipe ? 'Editar receta' : 'Nueva receta'}
        </p>
        <h1 className="mt-1 text-3xl sm:text-4xl">
          {initialRecipe ? initialRecipe.name : 'Crea tu receta'}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Completa los datos y mira el costo y la rentabilidad actualizarse
          mientras escribes.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start"
      >
        <div className="space-y-5">
          {/* Datos generales */}
          <section className="card p-5 sm:p-6" aria-labelledby="datos-receta">
            <h2 id="datos-receta" className="section-title">
              Datos de la receta
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="field-label" htmlFor="recipe-name">
                  Nombre de la receta
                </label>
                <input
                  id="recipe-name"
                  className={`field-input ${errors.name ? 'field-input-error' : ''}`}
                  value={draft.name}
                  onChange={(event) =>
                    updateDraftField('name', event.target.value)
                  }
                  placeholder="Ej. Brownies de chocolate"
                  aria-invalid={Boolean(errors.name)}
                />
                {errors.name && (
                  <p className="field-error" role="alert">
                    {errors.name}
                  </p>
                )}
              </div>
              <div>
                <label className="field-label" htmlFor="recipe-yield">
                  ¿Cuántas unidades salen de esta receta?
                </label>
                <input
                  id="recipe-yield"
                  className={`field-input ${errors.yieldQuantity ? 'field-input-error' : ''}`}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={draft.yieldQuantity}
                  onChange={(event) =>
                    updateDraftField('yieldQuantity', event.target.value)
                  }
                  placeholder="Ej. 12"
                  aria-invalid={Boolean(errors.yieldQuantity)}
                />
                {errors.yieldQuantity ? (
                  <p className="field-error" role="alert">
                    {errors.yieldQuantity}
                  </p>
                ) : (
                  <p className="field-help">
                    Obligatorio. Cuenta las porciones o piezas finales.
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Ingredientes */}
          <section className="card p-5 sm:p-6" aria-labelledby="ingredientes-receta">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 id="ingredientes-receta" className="section-title">
                  Ingredientes
                </h2>
                <p className="mt-1 text-xs text-muted">
                  Elige ingredientes guardados o crea uno nuevo aquí mismo.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setShowPicker(true)}
                >
                  <BasketIcon className="size-4" />
                  Elegir guardado
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setShowCreateIngredient(true)}
                >
                  <PlusIcon className="size-4" />
                  Crear nuevo
                </button>
              </div>
            </div>

            {draft.lines.length === 0 ? (
              <p className="mt-4 rounded-2xl border border-dashed border-peach-200 bg-cream-50 px-4 py-6 text-center text-sm text-muted">
                Aún no has añadido ingredientes a esta receta.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {draft.lines.map((line) => {
                  const linked = line.ingredientId
                    ? ingredientById.get(line.ingredientId)
                    : undefined
                  const displayName = linked?.name ?? line.name
                  const lineResult = lineResults.get(line.id)
                  const purchaseUnit = purchaseUnitForLine(line, ingredients)
                  const compatibleUnits = unitsForDimension(
                    unitDimension(purchaseUnit),
                  )
                  const isOk = lineResult?.status === 'ok'
                  return (
                    <li
                      key={line.id}
                      className="rounded-2xl border border-peach-100 bg-cream-50 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          {linked ? (
                            <p className="flex flex-wrap items-center gap-2 pt-1 font-semibold text-chocolate-900">
                              <span>{displayName}</span>
                              <span className="pill bg-peach-100 text-chocolate-700">
                                Del catálogo
                              </span>
                            </p>
                          ) : (
                            <div>
                              <label
                                className="field-label text-xs"
                                htmlFor={`line-name-${line.id}`}
                              >
                                Nombre del ingrediente
                              </label>
                              <input
                                id={`line-name-${line.id}`}
                                className={`field-input bg-white ${
                                  errors[`line-name-${line.id}`]
                                    ? 'field-input-error'
                                    : ''
                                }`}
                                value={line.name}
                                onChange={(event) =>
                                  updateLine(line.id, {
                                    name: event.target.value,
                                  })
                                }
                                aria-label="Nombre del ingrediente en la receta"
                                aria-invalid={Boolean(
                                  errors[`line-name-${line.id}`],
                                )}
                              />
                              {errors[`line-name-${line.id}`] && (
                                <p className="field-error" role="alert">
                                  {errors[`line-name-${line.id}`]}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeLine(line.id)}
                          aria-label={`Quitar ${displayName} de la receta`}
                          title="Quitar de la receta"
                          className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted transition-colors hover:bg-danger/10 hover:text-danger"
                        >
                          <TrashIcon className="size-4" />
                        </button>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1fr)_130px_auto] sm:items-end">
                        <div>
                          <label
                            className="field-label text-xs"
                            htmlFor={`line-qty-${line.id}`}
                          >
                            Cantidad usada
                          </label>
                          <input
                            id={`line-qty-${line.id}`}
                            className={`field-input bg-white ${
                              errors[`line-qty-${line.id}`] ||
                              lineResult?.status === 'incomplete'
                                ? 'field-input-error'
                                : ''
                            }`}
                            type="number"
                            inputMode="decimal"
                            min="0"
                            step="any"
                            value={line.usedQuantity}
                            onChange={(event) =>
                              updateLine(line.id, {
                                usedQuantity: event.target.value,
                              })
                            }
                            aria-invalid={
                              Boolean(errors[`line-qty-${line.id}`]) ||
                              lineResult?.status === 'incomplete'
                            }
                          />
                        </div>
                        <div>
                          <label
                            className="field-label text-xs"
                            htmlFor={`line-unit-${line.id}`}
                          >
                            Unidad
                          </label>
                          <select
                            id={`line-unit-${line.id}`}
                            className="field-input bg-white"
                            value={line.usedUnit}
                            onChange={(event) =>
                              updateLine(line.id, {
                                usedUnit: event.target.value as PurchaseUnit,
                              })
                            }
                          >
                            {compatibleUnits.map((unit) => (
                              <option key={unit} value={unit}>
                                {UNIT_LABELS[unit]}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="col-span-2 flex items-center justify-between gap-2 rounded-xl bg-white px-3.5 py-2.5 ring-1 ring-peach-100 sm:col-span-1 sm:min-w-32 sm:flex-col sm:items-end sm:justify-center sm:gap-0 sm:py-1.5">
                          <span className="text-xs text-muted">
                            Costo de esta cantidad
                          </span>
                          <span
                            className={`text-sm font-bold tabular-nums ${
                              isOk ? 'text-chocolate-900' : 'text-danger'
                            }`}
                          >
                            {isOk && lineResult?.cost != null
                              ? formatBs(lineResult.cost)
                              : 'Incompleto'}
                          </span>
                        </div>
                      </div>
                      {lineResult?.status === 'incomplete' &&
                        lineResult.message && (
                          <p className="field-error" role="alert">
                            <AlertIcon className="mt-0.5 size-4 shrink-0" />
                            {lineResult.message}
                          </p>
                        )}
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          {/* Costos adicionales */}
          <section className="card p-5 sm:p-6" aria-labelledby="otros-costos">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 id="otros-costos" className="section-title">
                  Otros costos{' '}
                  <span className="font-sans text-sm font-normal text-muted">
                    (opcional)
                  </span>
                </h2>
                <p className="mt-1 text-xs text-muted">
                  Envases, etiquetas, decoración, gas… Escribe el importe total
                  para toda la preparación.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm self-start sm:self-auto"
                onClick={addAdditionalCost}
              >
                <PlusIcon className="size-4" />
                Añadir costo adicional
              </button>
            </div>

            {draft.additionalCosts.length === 0 ? (
              <p className="mt-4 text-sm text-muted">
                Sin costos adicionales por ahora. Puedes añadirlos cuando los
                necesites.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {draft.additionalCosts.map((cost) => (
                  <li
                    key={cost.id}
                    className="rounded-2xl border border-peach-100 bg-cream-50 p-4"
                  >
                    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_150px_auto] sm:items-end">
                      <div>
                        <label
                          className="field-label text-xs"
                          htmlFor={`add-desc-${cost.id}`}
                        >
                          Descripción
                        </label>
                        <input
                          id={`add-desc-${cost.id}`}
                          className={`field-input bg-white ${
                            errors[`add-desc-${cost.id}`]
                              ? 'field-input-error'
                              : ''
                          }`}
                          value={cost.description}
                          onChange={(event) =>
                            updateAdditionalCost(cost.id, {
                              description: event.target.value,
                            })
                          }
                          placeholder="Ej. Envases"
                          aria-invalid={Boolean(errors[`add-desc-${cost.id}`])}
                        />
                      </div>
                      <div>
                        <label
                          className="field-label text-xs"
                          htmlFor={`add-amount-${cost.id}`}
                        >
                          Importe total (Bs)
                        </label>
                        <input
                          id={`add-amount-${cost.id}`}
                          className={`field-input bg-white ${
                            errors[`add-amount-${cost.id}`]
                              ? 'field-input-error'
                              : ''
                          }`}
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="any"
                          value={cost.amount}
                          onChange={(event) =>
                            updateAdditionalCost(cost.id, {
                              amount: event.target.value,
                            })
                          }
                          placeholder="0,00"
                          aria-invalid={Boolean(errors[`add-amount-${cost.id}`])}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removeAdditionalCost(cost.id)}
                        aria-label={`Quitar costo adicional ${cost.description || ''}`.trim()}
                        title="Quitar costo adicional"
                        className="flex size-10 cursor-pointer items-center justify-center justify-self-end rounded-full text-muted transition-colors hover:bg-danger/10 hover:text-danger"
                      >
                        <TrashIcon className="size-4" />
                      </button>
                    </div>
                    {errors[`add-desc-${cost.id}`] && (
                      <p className="field-error" role="alert">
                        {errors[`add-desc-${cost.id}`]}
                      </p>
                    )}
                    {errors[`add-amount-${cost.id}`] && (
                      <p className="field-error" role="alert">
                        {errors[`add-amount-${cost.id}`]}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Precio y rentabilidad */}
          <section className="card p-5 sm:p-6" aria-labelledby="precio-venta">
            <h2 id="precio-venta" className="section-title">
              Precio y rentabilidad
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="field-label" htmlFor="recipe-sale-price">
                  Precio de venta por unidad{' '}
                  <span className="font-normal text-muted">(opcional)</span>
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm font-semibold text-muted">
                    Bs
                  </span>
                  <input
                    id="recipe-sale-price"
                    className={`field-input pl-11 ${
                      errors.salePricePerUnit ? 'field-input-error' : ''
                    }`}
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="any"
                    value={draft.salePricePerUnit}
                    onChange={(event) =>
                      updateDraftField('salePricePerUnit', event.target.value)
                    }
                    placeholder="0,00"
                    aria-invalid={Boolean(errors.salePricePerUnit)}
                  />
                </div>
                {errors.salePricePerUnit ? (
                  <p className="field-error" role="alert">
                    {errors.salePricePerUnit}
                  </p>
                ) : (
                  <p className="field-help">
                    Déjalo vacío si aún no sabes a cuánto venderás.
                  </p>
                )}
              </div>
              <div>
                <label className="field-label" htmlFor="recipe-target-margin">
                  Margen objetivo (%){' '}
                  <span className="font-normal text-muted">(opcional)</span>
                </label>
                <input
                  id="recipe-target-margin"
                  className={`field-input ${
                    errors.targetMarginPercent || targetMarginLiveInvalid
                      ? 'field-input-error'
                      : ''
                  }`}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  max="99.99"
                  step="any"
                  value={draft.targetMarginPercent}
                  onChange={(event) =>
                    updateDraftField('targetMarginPercent', event.target.value)
                  }
                  placeholder="Ej. 40"
                  aria-invalid={
                    Boolean(errors.targetMarginPercent) ||
                    targetMarginLiveInvalid
                  }
                  aria-describedby="recipe-target-margin-help"
                />
                <p
                  id="recipe-target-margin-help"
                  className={
                    targetMarginLiveInvalid || errors.targetMarginPercent
                      ? 'field-error'
                      : 'field-help'
                  }
                  role={targetMarginLiveInvalid ? 'alert' : undefined}
                >
                  {errors.targetMarginPercent ||
                  targetMarginLiveInvalid
                    ? 'El margen objetivo debe ser mayor o igual a 0% y menor que 100%.'
                    : 'Se usa para calcular el precio de venta sugerido.'}
                </p>
              </div>
            </div>
          </section>

          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-2xl border border-danger/25 bg-danger/10 px-4 py-3 text-sm text-danger"
            >
              <AlertIcon className="mt-0.5 size-4 shrink-0" />
              <p>{formError}</p>
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              {initialRecipe && (
                <button
                  type="button"
                  className="btn btn-ghost w-full text-danger hover:bg-danger/10 sm:w-auto"
                  onClick={() => setShowDeleteRecipe(true)}
                >
                  <TrashIcon className="size-4" />
                  Eliminar receta
                </button>
              )}
            </div>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Link to="/recetas" className="btn btn-secondary">
                Cancelar
              </Link>
              <button type="submit" className="btn btn-primary">
                Guardar receta
              </button>
            </div>
          </div>
        </div>

        <div className="lg:sticky lg:top-24">
          <ResultsPanel calculation={calculation} recipeName={draft.name} />
        </div>
      </form>

      {showPicker && (
        <IngredientPickerModal
          ingredients={ingredients}
          excludeIds={
            draft.lines
              .map((line) => line.ingredientId)
              .filter((value): value is string => value !== null)
          }
          onSelect={(ingredient) => {
            appendCatalogLine(ingredient)
            setShowPicker(false)
          }}
          onClose={() => setShowPicker(false)}
        />
      )}

      {showCreateIngredient && (
        <IngredientFormModal
          title="Nuevo ingrediente para la receta"
          submitLabel="Guardar ingrediente"
          onSave={handleCreateIngredient}
          onClose={() => setShowCreateIngredient(false)}
        />
      )}

      {showDeleteRecipe && initialRecipe && (
        <ConfirmDialog
          title={`¿Eliminar «${initialRecipe.name}»?`}
          confirmLabel="Eliminar receta"
          onConfirm={handleDeleteRecipe}
          onCancel={() => setShowDeleteRecipe(false)}
        >
          <p>
            Esta acción no se puede deshacer. Los ingredientes del catálogo se
            conservarán.
          </p>
        </ConfirmDialog>
      )}
    </div>
  )
}
