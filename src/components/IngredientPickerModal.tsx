import { useMemo, useState } from 'react'
import type { Ingredient } from '../types'
import { formatDecimal } from '../lib/format'
import { UNIT_LABELS } from '../lib/units'
import { Modal } from './Modal'
import { SearchIcon } from './icons'

interface IngredientPickerModalProps {
  ingredients: Ingredient[]
  excludeIds: string[]
  onSelect: (ingredient: Ingredient) => void
  onClose: () => void
}

export function IngredientPickerModal({
  ingredients,
  excludeIds,
  onSelect,
  onClose,
}: IngredientPickerModalProps) {
  const [search, setSearch] = useState('')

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

  return (
    <Modal title="Elegir ingrediente guardado" onClose={onClose}>
      <div className="relative mb-4">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted" />
        <input
          className="field-input pl-11"
          type="search"
          placeholder="Buscar por nombre…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Buscar ingrediente"
          autoFocus
        />
      </div>

      {ingredients.length === 0 ? (
        <p className="rounded-2xl bg-peach-50 px-4 py-5 text-sm text-muted">
          Aún no tienes ingredientes guardados. Cierra esta ventana y usa
          «Crear nuevo» para añadir el primero.
        </p>
      ) : filtered.length === 0 ? (
        <p className="rounded-2xl bg-peach-50 px-4 py-5 text-sm text-muted">
          No se encontraron ingredientes con «{search.trim()}».
        </p>
      ) : (
        <ul className="max-h-[50vh] space-y-2 overflow-y-auto pr-1">
          {filtered.map((ingredient) => {
            const alreadyUsed = excludeIds.includes(ingredient.id)
            return (
              <li key={ingredient.id}>
                <button
                  type="button"
                  disabled={alreadyUsed}
                  onClick={() => onSelect(ingredient)}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-peach-100 bg-cream-50 px-4 py-3 text-left transition-colors hover:border-caramel-500 hover:bg-peach-50 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:border-peach-100 disabled:hover:bg-cream-50"
                >
                  <span>
                    <span className="block font-semibold text-chocolate-900">
                      {ingredient.name}
                    </span>
                    <span className="text-xs text-muted">
                      Compra: {formatDecimal(ingredient.purchaseQuantity)} {UNIT_LABELS[ingredient.purchaseUnit]} · Bs{' '}
                      {formatDecimal(ingredient.purchasePrice)}
                    </span>
                  </span>
                  {alreadyUsed && (
                    <span className="pill bg-peach-100 text-chocolate-700">
                      Ya está en la receta
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </Modal>
  )
}
