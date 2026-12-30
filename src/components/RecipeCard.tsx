import { Link } from 'react-router-dom'
import type { Ingredient, Recipe } from '../types'
import { calculateRecipe } from '../lib/calculations'
import { formatBs, formatDecimal, formatPercent } from '../lib/format'
import { CheckIcon, ChevronRightIcon } from './icons'

function formatUnits(value: number): string {
  return Number.isInteger(value) ? String(value) : formatDecimal(value)
}

export function RecipeCard({
  recipe,
  ingredients,
  onRegisterProduction,
}: {
  recipe: Recipe
  ingredients: Ingredient[]
  onRegisterProduction?: (recipe: Recipe) => void
}) {
  const calc = calculateRecipe(recipe, ingredients)
  const unitWord = calc.yieldQuantity === 1 ? 'unidad' : 'unidades'

  return (
    <div className="card flex flex-col p-5 transition-all hover:-translate-y-0.5 hover:border-apricot-300">
      <Link
        to={`/recetas/${recipe.id}`}
        className="group flex items-center justify-between gap-4"
      >
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-xl text-chocolate-900">{recipe.name}</h3>
          <p className="mt-1 text-xs text-muted">
            {calc.yieldQuantity !== null
              ? `${formatUnits(calc.yieldQuantity)} ${unitWord}`
              : 'Unidades pendientes'}{' '}
            · {recipe.ingredients.length}{' '}
            {recipe.ingredients.length === 1 ? 'ingrediente' : 'ingredientes'}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {calc.costPerUnit !== null ? (
              <span className="pill bg-peach-50 text-chocolate-800">
                Costo/u: {formatBs(calc.costPerUnit)}
              </span>
            ) : (
              <span className="pill bg-peach-50 text-muted">Costo pendiente</span>
            )}
            {calc.hasSalePrice && calc.salePricePerUnit !== null && (
              <span className="pill bg-cream text-chocolate-700">
                Venta: {formatBs(calc.salePricePerUnit)}
              </span>
            )}
            {calc.marginPercent !== null && (
              <span
                className={`pill ${
                  calc.isLoss
                    ? 'bg-danger/10 text-danger'
                    : 'bg-success/10 text-success'
                }`}
              >
                {calc.isLoss ? 'Pérdida' : 'Margen'}:{' '}
                {formatPercent(calc.marginPercent)}
              </span>
            )}
            {calc.isLoss && calc.marginPercent === null && (
              <span className="pill bg-danger/10 text-danger">Pérdida</span>
            )}
          </div>
        </div>
        <ChevronRightIcon className="size-5 shrink-0 text-apricot-400 transition-transform group-hover:translate-x-0.5 group-hover:text-caramel-500" />
      </Link>
      {onRegisterProduction && (
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-peach-100 pt-3">
          <span className="text-xs text-muted">¿Ya la preparaste?</span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onRegisterProduction(recipe)}
          >
            <CheckIcon className="size-4" />
            Registrar preparación
          </button>
        </div>
      )}
    </div>
  )
}
