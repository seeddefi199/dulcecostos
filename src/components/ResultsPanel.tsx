import type { RecipeCalculation } from '../lib/calculations'
import { formatBs, formatDecimal, formatPercent } from '../lib/format'
import { AlertIcon } from './icons'

interface ResultsPanelProps {
  calculation: RecipeCalculation
  recipeName?: string
}

function Row({
  label,
  value,
  strong = false,
}: {
  label: string
  value: string
  strong?: boolean
}) {
  return (
    <div
      className={`flex items-baseline justify-between gap-4 py-2 ${
        strong ? 'border-t border-peach-50/15' : ''
      }`}
    >
      <span
        className={
          strong
            ? 'text-sm font-semibold text-peach-50'
            : 'text-sm text-peach-100/75'
        }
      >
        {label}
      </span>
      <span
        className={`text-right tabular-nums ${
          strong
            ? 'text-base font-bold text-peach-50'
            : 'text-sm font-semibold text-peach-50'
        }`}
      >
        {value}
      </span>
    </div>
  )
}

export function ResultsPanel({ calculation, recipeName }: ResultsPanelProps) {
  const {
    costPerUnit,
    totalIngredients,
    totalAdditionalCosts,
    totalProduction,
    yieldValid,
    hasSalePrice,
    salePricePerUnit,
    profitPerUnit,
    profitTotal,
    marginPercent,
    isLoss,
    lossPerUnit,
    suggestedPrice,
    targetMarginPercent,
    ingredientsComplete,
    additionalCostsComplete,
  } = calculation

  const hasHighlight = suggestedPrice !== null || costPerUnit !== null
  const highlightLabel =
    suggestedPrice !== null
      ? 'Precio de venta sugerido'
      : 'Costo por unidad'
  const highlightValue =
    suggestedPrice !== null
      ? formatBs(suggestedPrice)
      : costPerUnit !== null
        ? formatBs(costPerUnit)
        : '—'
  const highlightCaption =
    suggestedPrice !== null && targetMarginPercent !== null
      ? `Con margen objetivo de ${formatPercent(targetMarginPercent)} por unidad.`
      : costPerUnit !== null
        ? 'Añade un margen objetivo para ver el precio sugerido.'
        : 'Completa los datos de la receta para calcular.'

  return (
    <aside
      aria-label="Resumen de costos y rentabilidad"
      className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-chocolate-900 via-[#4b2511] to-[#2f160a] p-6 text-peach-50 shadow-[0_30px_60px_-35px_rgba(68,33,14,0.9)] sm:p-7"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-20 size-64 rounded-full border border-peach-200/15"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-8 -bottom-28 size-56 rounded-full bg-caramel-500/15 blur-2xl"
      />

      <div className="relative">
        <p className="eyebrow text-apricot-300">Resumen de tu receta</p>
        <h2 className="mt-1 text-2xl text-peach-50">
          {recipeName?.trim() || 'Nueva receta'}
        </h2>

        <div className="mt-5 rounded-3xl bg-white/[0.06] px-5 py-5 text-center ring-1 ring-peach-200/10">
          <p className="text-[0.68rem] font-bold tracking-[0.18em] text-peach-100/70 uppercase">
            {highlightLabel}
          </p>
          <p
            className={`mt-1 font-display text-4xl leading-tight tabular-nums sm:text-[2.6rem] ${
              hasHighlight ? 'text-peach-50' : 'text-peach-100/50'
            }`}
            data-testid="highlight-value"
          >
            {highlightValue}
          </p>
          <p className="mt-2 text-xs text-peach-100/70">{highlightCaption}</p>
        </div>

        {(!ingredientsComplete || !additionalCostsComplete) && (
          <div
            className="mt-4 flex items-start gap-2.5 rounded-2xl bg-warning/20 px-4 py-3 text-sm text-[#ffe2c2] ring-1 ring-warning/30"
            role="status"
          >
            <AlertIcon className="mt-0.5 size-4 shrink-0" />
            <p>
              Hay datos incompletos o inválidos marcados en el formulario. El
              costo total se mostrará cuando estén completos.
            </p>
          </div>
        )}

        {!yieldValid && totalProduction !== null && (
          <div
            className="mt-4 rounded-2xl bg-warning/20 px-4 py-3 text-sm text-[#ffe2c2] ring-1 ring-warning/30"
            role="status"
          >
            Indica cuántas unidades salen de la receta para calcular el costo
            por unidad.
          </div>
        )}

        <div className="mt-4 divide-y divide-peach-50/0">
          <Row
            label="Costo de ingredientes"
            value={
              totalIngredients !== null ? formatBs(totalIngredients) : 'Pendiente'
            }
          />
          <Row
            label="Costos adicionales"
            value={
              totalAdditionalCosts !== null
                ? formatBs(totalAdditionalCosts)
                : 'Pendiente'
            }
          />
          <Row
            label="Costo total de producción"
            value={
              totalProduction !== null ? formatBs(totalProduction) : 'Pendiente'
            }
            strong
          />
          <Row
            label="Unidades producidas"
            value={
              calculation.yieldQuantity !== null
                ? formatDecimal(calculation.yieldQuantity)
                : 'Pendiente'
            }
          />
          <Row
            label="Costo por unidad"
            value={costPerUnit !== null ? formatBs(costPerUnit) : 'Pendiente'}
            strong
          />
          <Row
            label="Precio de venta por unidad"
            value={hasSalePrice ? formatBs(salePricePerUnit ?? 0) : 'Sin definir'}
          />
          <Row
            label="Ganancia por unidad"
            value={
              profitPerUnit !== null ? formatBs(profitPerUnit) : 'Pendiente'
            }
          />
          <Row
            label="Ganancia de toda la producción"
            value={profitTotal !== null ? formatBs(profitTotal) : 'Pendiente'}
          />
          <Row
            label="Margen de ganancia"
            value={
              marginPercent !== null
                ? formatPercent(marginPercent)
                : hasSalePrice && salePricePerUnit === 0
                  ? 'No disponible'
                  : 'Pendiente'
            }
            strong
          />
        </div>

        {isLoss && lossPerUnit !== null && (
          <div
            className="mt-4 flex items-start gap-2.5 rounded-2xl bg-danger/25 px-4 py-3 text-sm text-[#ffd9d4] ring-1 ring-macaron-300/40"
            role="alert"
          >
            <AlertIcon className="mt-0.5 size-4 shrink-0" />
            <p>
              Advertencia de pérdida: el precio de venta es menor que el costo
              por unidad. Pierdes {formatBs(lossPerUnit)} por unidad.
            </p>
          </div>
        )}

        {!hasSalePrice && !isLoss && costPerUnit !== null && (
          <p className="mt-4 rounded-2xl bg-white/[0.06] px-4 py-3 text-xs leading-relaxed text-peach-100/75">
            Añade un precio de venta por unidad para calcular la ganancia y el
            margen. También puedes definir un margen objetivo para obtener un
            precio sugerido.
          </p>
        )}

        {hasSalePrice && salePricePerUnit === 0 && costPerUnit !== null && (
          <p className="mt-4 rounded-2xl bg-white/[0.06] px-4 py-3 text-xs leading-relaxed text-peach-100/75">
            Con precio de venta Bs 0,00 no se puede calcular el margen
            porcentual.
          </p>
        )}
      </div>
    </aside>
  )
}
