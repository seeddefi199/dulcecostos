import { useId, useState, type FormEvent } from 'react'
import type { Ingredient, PurchaseUnit } from '../types'
import type { IngredientInput } from '../state/AppStore'
import { parseNumberInput, toInputValue } from '../lib/format'
import { UNIT_LABELS, UNIT_NAMES, UNITS } from '../lib/units'
import { Modal } from './Modal'

interface IngredientFormModalProps {
  title: string
  initial?: Ingredient | null
  submitLabel: string
  onSave: (input: IngredientInput) => void
  onClose: () => void
}

interface FormErrors {
  name?: string
  purchaseQuantity?: string
  purchasePrice?: string
}

export function IngredientFormModal({
  title,
  initial,
  submitLabel,
  onSave,
  onClose,
}: IngredientFormModalProps) {
  const idPrefix = useId()
  const [name, setName] = useState(initial?.name ?? '')
  const [quantity, setQuantity] = useState(
    toInputValue(initial?.purchaseQuantity),
  )
  const [unit, setUnit] = useState<PurchaseUnit>(
    initial?.purchaseUnit ?? 'kg',
  )
  const [price, setPrice] = useState(toInputValue(initial?.purchasePrice))
  const [errors, setErrors] = useState<FormErrors>({})

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors: FormErrors = {}
    const trimmedName = name.trim()
    const parsedQuantity = parseNumberInput(quantity)
    const parsedPrice = parseNumberInput(price)

    if (!trimmedName) {
      nextErrors.name = 'Escribe un nombre para el ingrediente.'
    }
    if (parsedQuantity === null || parsedQuantity <= 0) {
      nextErrors.purchaseQuantity =
        'La cantidad comprada debe ser un número mayor que cero.'
    }
    if (parsedPrice === null || parsedPrice < 0) {
      nextErrors.purchasePrice =
        'El precio de compra debe ser un número mayor o igual a cero.'
    }

    setErrors(nextErrors)
    if (
      Object.keys(nextErrors).length > 0 ||
      parsedQuantity === null ||
      parsedPrice === null
    ) {
      return
    }

    onSave({
      name: trimmedName,
      purchaseQuantity: parsedQuantity,
      purchaseUnit: unit,
      purchasePrice: parsedPrice,
    })
  }

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label className="field-label" htmlFor={`${idPrefix}-name`}>
            Nombre del ingrediente
          </label>
          <input
            id={`${idPrefix}-name`}
            className={`field-input ${errors.name ? 'field-input-error' : ''}`}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Ej. Azúcar blanca"
            autoFocus
            aria-invalid={Boolean(errors.name)}
          />
          {errors.name && (
            <p className="field-error" role="alert">
              {errors.name}
            </p>
          )}
        </div>

        <div className="grid grid-cols-[1fr_auto] gap-3">
          <div>
            <label className="field-label" htmlFor={`${idPrefix}-qty`}>
              Cantidad comprada
            </label>
            <input
              id={`${idPrefix}-qty`}
              className={`field-input ${errors.purchaseQuantity ? 'field-input-error' : ''}`}
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              placeholder="Ej. 1"
              aria-invalid={Boolean(errors.purchaseQuantity)}
            />
          </div>
          <div>
            <label className="field-label" htmlFor={`${idPrefix}-unit`}>
              Unidad
            </label>
            <select
              id={`${idPrefix}-unit`}
              className="field-input min-w-28"
              value={unit}
              onChange={(event) =>
                setUnit(event.target.value as PurchaseUnit)
              }
            >
              {UNITS.map((option) => (
                <option key={option} value={option}>
                  {UNIT_LABELS[option]} — {UNIT_NAMES[option]}
                </option>
              ))}
            </select>
          </div>
        </div>
        {errors.purchaseQuantity && (
          <p className="field-error -mt-2" role="alert">
            {errors.purchaseQuantity}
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
              className={`field-input pl-11 ${errors.purchasePrice ? 'field-input-error' : ''}`}
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              placeholder="0,00"
              aria-invalid={Boolean(errors.purchasePrice)}
            />
          </div>
          {errors.purchasePrice ? (
            <p className="field-error" role="alert">
              {errors.purchasePrice}
            </p>
          ) : (
            <p className="field-help">
              Lo que pagas por toda la presentación comprada.
            </p>
          )}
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
