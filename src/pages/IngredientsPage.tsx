import { useMemo, useState } from 'react'
import type { Ingredient } from '../types'
import { useAppStore, type IngredientInput } from '../state/AppStore'
import { computeStock, formatBaseQuantity } from '../lib/inventory'
import { formatDecimal } from '../lib/format'
import { UNIT_LABELS, unitDimension } from '../lib/units'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { IngredientFormModal } from '../components/IngredientFormModal'
import {
  BasketIcon,
  EditIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
} from '../components/icons'

type FormState =
  | { mode: 'create' }
  | { mode: 'edit'; ingredient: Ingredient }
  | null

export function IngredientsPage() {
  const {
    ingredients,
    purchases,
    productions,
    addIngredient,
    updateIngredient,
    deleteIngredient,
    getIngredientUsageCount,
  } = useAppStore()
  const [search, setSearch] = useState('')
  const [formState, setFormState] = useState<FormState>(null)
  const [deleteTarget, setDeleteTarget] = useState<Ingredient | null>(null)

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    const sorted = [...ingredients].sort((a, b) =>
      a.name.localeCompare(b.name, 'es'),
    )
    if (!query) return sorted
    return sorted.filter((ingredient) =>
      ingredient.name.toLowerCase().includes(query),
    )
  }, [ingredients, search])

  const handleSave = (input: IngredientInput) => {
    if (formState?.mode === 'edit') {
      updateIngredient(formState.ingredient.id, input)
    } else {
      addIngredient(input)
    }
    setFormState(null)
  }

  const handleConfirmDelete = () => {
    if (!deleteTarget) return
    deleteIngredient(deleteTarget.id)
    setDeleteTarget(null)
  }

  const stock = useMemo(
    () => computeStock(purchases, productions),
    [purchases, productions],
  )

  const usageCount = deleteTarget ? getIngredientUsageCount(deleteTarget.id) : 0
  const purchaseCount = deleteTarget
    ? purchases.filter((purchase) => purchase.ingredientId === deleteTarget.id)
        .length
    : 0

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Tu despensa</p>
          <h1 className="mt-1 text-3xl sm:text-4xl">Mis ingredientes</h1>
          <p className="mt-2 text-sm text-muted">
            Registra lo que compras y su presentación; DulceCostos calcula el
            costo según la cantidad que uses en cada receta.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary self-start sm:self-auto"
          onClick={() => setFormState({ mode: 'create' })}
        >
          <PlusIcon className="size-4" />
          Añadir ingrediente
        </button>
      </div>

      {ingredients.length === 0 ? (
        <div className="card flex flex-col items-center px-6 py-12 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-peach-50 text-caramel-500">
            <BasketIcon className="size-7" />
          </span>
          <h2 className="mt-4 text-xl">Tu catálogo está vacío</h2>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
            Añade tu primer ingrediente con la cantidad que compras y lo que
            pagas por ella. También puedes crearlo desde una receta.
          </p>
          <button
            type="button"
            className="btn btn-primary mt-5"
            onClick={() => setFormState({ mode: 'create' })}
          >
            <PlusIcon className="size-4" />
            Añadir mi primer ingrediente
          </button>
        </div>
      ) : (
        <>
          <div className="relative max-w-md">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted" />
            <input
              type="search"
              className="field-input pl-11"
              placeholder="Buscar ingrediente…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Buscar ingrediente"
            />
          </div>

          {filtered.length === 0 ? (
            <p className="card px-5 py-8 text-center text-sm text-muted">
              No se encontraron ingredientes con «{search.trim()}».
            </p>
          ) : (
            <ul className="space-y-3">
              {filtered.map((ingredient) => {
                const status = stock.get(ingredient.id)
                return (
                <li
                  key={ingredient.id}
                  className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                >
                  <div className="min-w-0">
                    <h2 className="truncate font-sans text-base font-bold text-chocolate-900">
                      {ingredient.name}
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                      Compra:{' '}
                      <span className="font-semibold text-chocolate-800">
                        {formatDecimal(ingredient.purchaseQuantity)}{' '}
                        {UNIT_LABELS[ingredient.purchaseUnit]}
                      </span>{' '}
                      por{' '}
                      <span className="font-semibold text-chocolate-800">
                        Bs {formatDecimal(ingredient.purchasePrice)}
                      </span>
                    </p>
                    {status && (
                      <p className="mt-1 text-xs text-muted">
                        Existencias:{' '}
                        <span
                          className={`font-semibold ${
                            status.availableBase < 0
                              ? 'text-danger'
                              : 'text-success'
                          }`}
                        >
                          {formatBaseQuantity(
                            status.availableBase,
                            unitDimension(ingredient.purchaseUnit),
                          )}
                        </span>{' '}
                        disponibles
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm flex-1 sm:flex-none"
                      onClick={() =>
                        setFormState({ mode: 'edit', ingredient })
                      }
                    >
                      <EditIcon className="size-4" />
                      Editar
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm flex-1 text-danger hover:bg-danger/10 sm:flex-none"
                      onClick={() => setDeleteTarget(ingredient)}
                    >
                      <TrashIcon className="size-4" />
                      Eliminar
                    </button>
                  </div>
                </li>
                )
              })}
            </ul>
          )}
        </>
      )}

      {formState && (
        <IngredientFormModal
          title={
            formState.mode === 'edit'
              ? 'Editar ingrediente'
              : 'Nuevo ingrediente'
          }
          initial={
            formState.mode === 'edit' ? formState.ingredient : null
          }
          submitLabel={
            formState.mode === 'edit' ? 'Guardar cambios' : 'Guardar ingrediente'
          }
          onSave={handleSave}
          onClose={() => setFormState(null)}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={`¿Eliminar «${deleteTarget.name}»?`}
          confirmLabel="Eliminar ingrediente"
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteTarget(null)}
        >
          {usageCount > 0 && (
            <p>
              Este ingrediente se usa en {usageCount}{' '}
              {usageCount === 1 ? 'receta' : 'recetas'}. Al eliminarlo,{' '}
              {usageCount === 1 ? 'esa receta conservará' : 'esas recetas conservarán'}{' '}
              los últimos datos de compra como copia independiente para no
              perder el cálculo.
            </p>
          )}
          {purchaseCount > 0 && (
            <p className="mt-2">
              También se eliminarán {purchaseCount}{' '}
              {purchaseCount === 1
                ? 'compra registrada'
                : 'compras registradas'}{' '}
              de este ingrediente y sus consumos en preparaciones.
            </p>
          )}
          {usageCount === 0 && purchaseCount === 0 && (
            <p>Esta acción no se puede deshacer.</p>
          )}
        </ConfirmDialog>
      )}
    </div>
  )
}
