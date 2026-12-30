import { useId, useState, type FormEvent } from 'react'
import type { Ingredient, Purchase, PurchaseUnit } from '../types'
import type { PurchaseInput, StoreResult } from '../state/AppStore'
import {
  parseNumberInput,
  toInputValue,
  todayDateInputValue,
} from '../lib/format'
import {
  UNIT_LABELS,
  areUnitsCompatible,
  unitDimension,
  unitsForDimension,
} from '../lib/units'
import { Modal } from './Modal'
import { AlertIcon } from './icons'

interface PurchaseFormModalProps {
  title: string
  ingredients: Ingredient[]
  initial?: Purchase | null
  submitLabel: string
  onSave: (input: PurchaseInput) => StoreResult
  onClose: () => void
}

type FieldKey =
  | 'ingredientId'
  | 'supplier'
  | 'purchaseDate'
  | 'quantity'
  | 'totalPrice'

export function PurchaseFormModal({
  title,
  ingredients,
  initial,
  submitLabel,
  onSave,
  onClose,
}: PurchaseFormModalProps) {
  const idPrefix = useId()
  const sortedIngredients = [...ingredients].sort((a, b) =>
    a.name.localeCompare(b.name, 'es'),
  )
  const initialIngredient = initial
    ? ingredients.find((item) => item.id === initial.ingredientId)
    : undefined

  const [ingredientId, setIngredientId] = useState(
    initial?.ingredientId ??
      (sortedIngredients.length === 1 ? sortedIngredients[0].id : ''),
  )
  const [supplier, setSupplier] = useState(initial?.supplier ?? '')
  const [purchaseDate, setPurchaseDate] = useState(
    initial?.purchaseDate ?? todayDateInputValue(),
  )
  const [quantity, setQuantity] = useState(toInputValue(initial?.quantity))
  const [unit, setUnit] = useState<PurchaseUnit>(
    initial?.unit ?? initialIngredient?.purchaseUnit ?? 'kg',
  )
  const [totalPrice, setTotalPrice] = useState(
    toInputValue(initial?.totalPrice),
  )
  const [detail, setDetail] = useState(initial?.detail ?? '')
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({})
  const [formError, setFormError] = useState<string | null>(null)

  const selectedIngredient = ingredients.find(
    (item) => item.id === ingredientId,
  )
  const compatibleUnits = selectedIngredient
    ? unitsForDimension(unitDimension(selectedIngredient.purchaseUnit))
    : []

  const handleIngredientChange = (nextId: string) => {
    setIngredientId(nextId)
    const next = ingredients.find((item) => item.id === nextId)
    if (next) setUnit(next.purchaseUnit)
    setErrors((prev) => ({ ...prev, ingredientId: undefined }))
    setFormError(null)
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors: Partial<Record<FieldKey, string>> = {}
    const parsedQuantity = parseNumberInput(quantity)
    const parsedPrice = parseNumberInput(totalPrice)

    if (!selectedIngredient) {
      nextErrors.ingredientId = 'Elige un ingrediente del catálogo.'
    }
    if (!supplier.trim()) {
      nextErrors.supplier = 'Indica la tienda o proveedor.'
    }
    if (!purchaseDate) {
      nextErrors.purchaseDate = 'Indica la fecha de la compra.'
    }
    if (parsedQuantity === null || parsedQuantity <= 0) {
      nextErrors.quantity = 'La cantidad comprada debe ser mayor que cero.'
    }
    if (parsedPrice === null || parsedPrice < 0) {
      nextErrors.totalPrice =
        'El precio total debe ser un número mayor o igual a cero.'
    }

    if (
      selectedIngredient &&
      parsedQuantity !== null &&
      parsedQuantity > 0 &&
      !areUnitsCompatible(unit, selectedIngredient.purchaseUnit)
    ) {
      setFormError(
        'La unidad elegida no es compatible con la unidad de compra del ingrediente.',
      )
      return
    }

    setErrors(nextErrors)
    if (
      Object.keys(nextErrors).length > 0 ||
      !selectedIngredient ||
      parsedQuantity === null ||
      parsedPrice === null
    ) {
      return
    }

    const result = onSave({
      ingredientId: selectedIngredient.id,
      supplier: supplier.trim(),
      purchaseDate,
      detail: detail.trim(),
      quantity: parsedQuantity,
      unit,
      totalPrice: parsedPrice,
    })
    if (!result.ok) {
      setFormError(result.error)
      return
    }
    onClose()
  }

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-2xl border border-danger/25 bg-danger/10 px-4 py-3 text-sm text-danger"
          >
            <AlertIcon className="mt-0.5 size-4 shrink-0" />
            <p>{formError}</p>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="field-label" htmlFor={`${idPrefix}-ingredient`}>
              Ingrediente
            </label>
            <select
              id={`${idPrefix}-ingredient`}
              className={`field-input ${
                errors.ingredientId ? 'field-input-error' : ''
              }`}
              value={ingredientId}
              onChange={(event) => handleIngredientChange(event.target.value)}
              disabled={Boolean(initial)}
              aria-invalid={Boolean(errors.ingredientId)}
            >
              <option value="">Selecciona un ingrediente…</option>
              {sortedIngredients.map((ingredient) => (
                <option key={ingredient.id} value={ingredient.id}>
                  {ingredient.name}
                </option>
              ))}
            </select>
            {errors.ingredientId && (
              <p className="field-error" role="alert">
                {errors.ingredientId}
              </p>
            )}
            {initial && (
              <p className="field-help">
                El ingrediente no se puede cambiar al editar una compra.
              </p>
            )}
          </div>
          <div>
            <label className="field-label" htmlFor={`${idPrefix}-date`}>
              Fecha de compra
            </label>
            <input
              id={`${idPrefix}-date`}
              className={`field-input ${
                errors.purchaseDate ? 'field-input-error' : ''
              }`}
              type="date"
              value={purchaseDate}
              onChange={(event) => {
                setPurchaseDate(event.target.value)
                setErrors((prev) => ({ ...prev, purchaseDate: undefined }))
              }}
              aria-invalid={Boolean(errors.purchaseDate)}
            />
            {errors.purchaseDate && (
              <p className="field-error" role="alert">
                {errors.purchaseDate}
              </p>
            )}
          </div>
        </div>

        <div>
          <label className="field-label" htmlFor={`${idPrefix}-supplier`}>
            Tienda o proveedor
          </label>
          <input
            id={`${idPrefix}-supplier`}
            className={`field-input ${
              errors.supplier ? 'field-input-error' : ''
            }`}
            value={supplier}
            onChange={(event) => {
              setSupplier(event.target.value)
              setErrors((prev) => ({ ...prev, supplier: undefined }))
            }}
            placeholder="Ej. Mercado central"
            aria-invalid={Boolean(errors.supplier)}
          />
          {errors.supplier && (
            <p className="field-error" role="alert">
              {errors.supplier}
            </p>
          )}
        </div>

        <div className="grid grid-cols-[1fr_auto] gap-3">
          <div>
            <label className="field-label" htmlFor={`${idPrefix}-quantity`}>
              Cantidad comprada
            </label>
            <input
              id={`${idPrefix}-quantity`}
              className={`field-input ${
                errors.quantity ? 'field-input-error' : ''
              }`}
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={quantity}
              onChange={(event) => {
                setQuantity(event.target.value)
                setErrors((prev) => ({ ...prev, quantity: undefined }))
              }}
              placeholder="Ej. 1"
              aria-invalid={Boolean(errors.quantity)}
            />
          </div>
          <div>
            <label className="field-label" htmlFor={`${idPrefix}-unit`}>
              Unidad
            </label>
            <select
              id={`${idPrefix}-unit`}
              className="field-input min-w-24"
              value={unit}
              onChange={(event) =>
                setUnit(event.target.value as PurchaseUnit)
              }
              disabled={!selectedIngredient}
            >
              {(compatibleUnits.length > 0
                ? compatibleUnits
                : (['kg', 'g', 'l', 'ml', 'unit'] as PurchaseUnit[])
              ).map((option) => (
                <option key={option} value={option}>
                  {UNIT_LABELS[option]}
                </option>
              ))}
            </select>
          </div>
        </div>
        {errors.quantity && (
          <p className="field-error -mt-2" role="alert">
            {errors.quantity}
          </p>
        )}

        <div>
          <label className="field-label" htmlFor={`${idPrefix}-price`}>
            Precio total pagado
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm font-semibold text-muted">
              Bs
            </span>
            <input
              id={`${idPrefix}-price`}
              className={`field-input pl-11 ${
                errors.totalPrice ? 'field-input-error' : ''
              }`}
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={totalPrice}
              onChange={(event) => {
                setTotalPrice(event.target.value)
                setErrors((prev) => ({ ...prev, totalPrice: undefined }))
              }}
              placeholder="0,00"
              aria-invalid={Boolean(errors.totalPrice)}
            />
          </div>
          {errors.totalPrice ? (
            <p className="field-error" role="alert">
              {errors.totalPrice}
            </p>
          ) : (
            <p className="field-help">
              Lo que pagaste por toda esta compra. El costo de las recetas usa
              el precio de referencia del catálogo de ingredientes.
            </p>
          )}
        </div>

        <div>
          <label className="field-label" htmlFor={`${idPrefix}-detail`}>
            Detalle <span className="font-normal text-muted">(opcional)</span>
          </label>
          <input
            id={`${idPrefix}-detail`}
            className="field-input"
            value={detail}
            onChange={(event) => setDetail(event.target.value)}
            placeholder="Ej. Bolsa de 1 kg, marca…"
          />
        </div>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary">
            {submitLabel}
          </button>
        </div>
      </form>
    </Modal>
  )
}
