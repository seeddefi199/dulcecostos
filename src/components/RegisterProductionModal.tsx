import { useId, useMemo, useState, type FormEvent } from 'react'
import type { ProductionRecord, Recipe } from '../types'
import { useAppStore } from '../state/AppStore'
import {
  formatBaseQuantity,
  planProduction,
} from '../lib/inventory'
import { Modal } from './Modal'
import { AlertIcon, CheckIcon } from './icons'

interface RegisterProductionModalProps {
  recipe: Recipe
  onRegistered: (record: ProductionRecord) => void
  onClose: () => void
}

export function RegisterProductionModal({
  recipe,
  onRegistered,
  onClose,
}: RegisterProductionModalProps) {
  const { ingredients, purchases, productions, registerProduction } =
    useAppStore()
  const noteId = useId()
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)

  const plan = useMemo(
    () =>
      planProduction(recipe, ingredients, {
        ingredients,
        recipes: [recipe],
        purchases,
        productions,
      }),
    [recipe, ingredients, purchases, productions],
  )

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const result = registerProduction(recipe, note)
    if (!result.ok) {
      setError(result.error)
      return
    }
    onRegistered(result.record)
  }

  return (
    <Modal title="Registrar preparación" onClose={onClose} maxWidthClass="max-w-xl">
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm leading-relaxed text-muted">
          Se descontarán de tus existencias los ingredientes de{' '}
          <strong className="font-semibold text-chocolate-900">
            {recipe.name}
          </strong>
          . El sobrante quedará disponible para otras recetas o pedidos.
        </p>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-2xl border border-danger/25 bg-danger/10 px-4 py-3 text-sm text-danger"
          >
            <AlertIcon className="mt-0.5 size-4 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {!plan.ok && plan.missing.length > 0 && (
          <div
            role="alert"
            className="rounded-2xl border border-danger/25 bg-danger/10 px-4 py-3 text-sm text-danger"
          >
            <p className="flex items-start gap-2 font-semibold">
              <AlertIcon className="mt-0.5 size-4 shrink-0" />
              No hay existencias suficientes
            </p>
            <ul className="mt-2 space-y-1 pl-6 text-sm">
              {plan.missing.map((item) => (
                <li key={item.ingredientId} className="list-disc">
                  <strong>{item.name}</strong>: necesitas{' '}
                  {formatBaseQuantity(item.neededBase, item.dimension)} y tienes{' '}
                  {formatBaseQuantity(item.availableBase, item.dimension)}.
                </li>
              ))}
            </ul>
            <p className="mt-2">
              Registra primero las compras que faltan en «Compras».
            </p>
          </div>
        )}

        {!plan.ok && plan.issues.length > 0 && (
          <div
            role="alert"
            className="rounded-2xl border border-danger/25 bg-danger/10 px-4 py-3 text-sm text-danger"
          >
            <ul className="space-y-1">
              {plan.issues.map((issue) => (
                <li key={issue} className="flex items-start gap-2">
                  <AlertIcon className="mt-0.5 size-4 shrink-0" />
                  <span>{issue}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {plan.requirements.length > 0 && (
          <div className="rounded-2xl border border-peach-100 bg-cream-50 p-4">
            <p className="text-xs font-bold tracking-wide text-muted uppercase">
              Ingredientes que se descontarán
            </p>
            <ul className="mt-2 divide-y divide-peach-100 text-sm">
              {plan.requirements.map((requirement) => {
                const remaining = requirement.availableBase - requirement.baseQuantity
                return (
                  <li
                    key={requirement.ingredientId}
                    className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
                  >
                    <span className="font-semibold text-chocolate-900">
                      {requirement.name}
                    </span>
                    <span className="text-right text-xs text-muted">
                      Usas{' '}
                      <strong className="text-chocolate-800">
                        {formatBaseQuantity(requirement.baseQuantity, requirement.dimension)}
                      </strong>{' '}
                      · tienes{' '}
                      {formatBaseQuantity(
                        Math.max(0, requirement.availableBase),
                        requirement.dimension,
                      )}{' '}
                      · quedan{' '}
                      <strong
                        className={
                          remaining < 0 ? 'text-danger' : 'text-success'
                        }
                      >
                        {formatBaseQuantity(
                          Math.max(0, remaining),
                          requirement.dimension,
                        )}
                      </strong>
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        )}

        {plan.ok && (
          <p className="flex items-start gap-2 rounded-2xl bg-success/10 px-4 py-3 text-sm text-success">
            <CheckIcon className="mt-0.5 size-4 shrink-0" />
            Hay existencias suficientes para preparar esta receta.
          </p>
        )}

        <div>
          <label className="field-label" htmlFor={noteId}>
            Nota <span className="font-normal text-muted">(opcional)</span>
          </label>
          <input
            id={noteId}
            className="field-input"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Ej. Pedido de María"
          />
        </div>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={!plan.ok}>
            Registrar preparación
          </button>
        </div>
      </form>
    </Modal>
  )
}
