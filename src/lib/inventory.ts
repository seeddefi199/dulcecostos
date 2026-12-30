import type {
  AppData,
  Dimension,
  Ingredient,
  ProductionItem,
  ProductionRecord,
  Purchase,
  Recipe,
} from '../types'
import { formatDecimal } from './format'
import { areUnitsCompatible, isPurchaseUnit, toBaseUnit, unitDimension } from './units'

export const STOCK_EPSILON = 1e-9

export interface StockStatus {
  ingredientId: string
  purchasedBase: number
  consumedBase: number
  availableBase: number
  totalSpent: number
  averageCostPerBase: number | null
  remainingValue: number | null
}

/**
 * Calcula las existencias por ingrediente en unidad base:
 * compras registradas (convertidas a g/ml/u) menos consumos de preparaciones.
 */
export function computeStock(
  purchases: Purchase[],
  productions: ProductionRecord[],
): Map<string, StockStatus> {
  const totals = new Map<
    string,
    { purchasedBase: number; consumedBase: number; totalSpent: number }
  >()

  const getTotals = (ingredientId: string) => {
    let entry = totals.get(ingredientId)
    if (!entry) {
      entry = { purchasedBase: 0, consumedBase: 0, totalSpent: 0 }
      totals.set(ingredientId, entry)
    }
    return entry
  }

  for (const purchase of purchases) {
    if (!isPurchaseUnit(purchase.unit)) continue
    if (!Number.isFinite(purchase.quantity) || purchase.quantity <= 0) continue
    const entry = getTotals(purchase.ingredientId)
    entry.purchasedBase += toBaseUnit(purchase.quantity, purchase.unit)
    if (Number.isFinite(purchase.totalPrice) && purchase.totalPrice >= 0) {
      entry.totalSpent += purchase.totalPrice
    }
  }

  for (const production of productions) {
    for (const item of production.items) {
      if (!isPurchaseUnit(item.usedUnit)) continue
      if (!Number.isFinite(item.usedQuantity) || item.usedQuantity <= 0) continue
      const entry = getTotals(item.ingredientId)
      entry.consumedBase += toBaseUnit(item.usedQuantity, item.usedUnit)
    }
  }

  const statuses = new Map<string, StockStatus>()
  for (const [ingredientId, entry] of totals) {
    const availableBase = entry.purchasedBase - entry.consumedBase
    const averageCostPerBase =
      entry.purchasedBase > 0 ? entry.totalSpent / entry.purchasedBase : null
    statuses.set(ingredientId, {
      ingredientId,
      purchasedBase: entry.purchasedBase,
      consumedBase: entry.consumedBase,
      availableBase,
      totalSpent: entry.totalSpent,
      averageCostPerBase,
      remainingValue:
        averageCostPerBase !== null && availableBase > 0
          ? averageCostPerBase * availableBase
          : averageCostPerBase !== null
            ? 0
            : null,
    })
  }
  return statuses
}

export function getStockForIngredient(
  data: AppData,
  ingredientId: string,
): StockStatus {
  const status = computeStock(data.purchases, data.productions).get(ingredientId)
  return (
    status ?? {
      ingredientId,
      purchasedBase: 0,
      consumedBase: 0,
      availableBase: 0,
      totalSpent: 0,
      averageCostPerBase: null,
      remainingValue: null,
    }
  )
}

/** Formatea una cantidad en unidad base usando g/kg, ml/L o u. */
export function formatBaseQuantity(baseQuantity: number, dimension: Dimension): string {
  if (!Number.isFinite(baseQuantity)) return '—'
  if (dimension === 'mass') {
    return Math.abs(baseQuantity) >= 1000
      ? `${formatDecimal(baseQuantity / 1000)} kg`
      : `${formatDecimal(baseQuantity)} g`
  }
  if (dimension === 'volume') {
    return Math.abs(baseQuantity) >= 1000
      ? `${formatDecimal(baseQuantity / 1000)} L`
      : `${formatDecimal(baseQuantity)} ml`
  }
  return `${formatDecimal(baseQuantity)} u`
}

export interface ProductionRequirement {
  ingredientId: string
  name: string
  usedQuantity: number
  usedUnit: ProductionItem['usedUnit']
  baseQuantity: number
  availableBase: number
  dimension: Dimension
}

export interface MissingStock {
  ingredientId: string
  name: string
  neededBase: number
  availableBase: number
  dimension: Dimension
}

export type ProductionPlan =
  | {
      ok: true
      items: ProductionItem[]
      requirements: ProductionRequirement[]
    }
  | {
      ok: false
      error: string
      issues: string[]
      missing: MissingStock[]
      requirements: ProductionRequirement[]
    }

/**
 * Comprueba si una receta puede prepararse con las existencias actuales y
 * calcula los consumos a registrar. No modifica datos.
 */
export function planProduction(
  recipe: Recipe,
  catalog: Ingredient[],
  data: AppData,
): ProductionPlan {
  const requirements: ProductionRequirement[] = []
  const items: ProductionItem[] = []
  const issues: string[] = []

  if (recipe.ingredients.length === 0) {
    return {
      ok: false,
      error: 'La receta no tiene ingredientes para descontar de las existencias.',
      issues: ['La receta no tiene ingredientes.'],
      missing: [],
      requirements: [],
    }
  }

  const stock = computeStock(data.purchases, data.productions)
  const needed = new Map<
    string,
    {
      name: string
      usedQuantity: number
      usedUnit: ProductionItem['usedUnit']
      baseQuantity: number
      dimension: Dimension
    }
  >()

  for (const line of recipe.ingredients) {
    const linked = line.ingredientId
      ? catalog.find((ingredient) => ingredient.id === line.ingredientId)
      : undefined
    if (!linked) {
      issues.push(
        `«${line.name}» no está en tu catálogo. Para descontar existencias, todos los ingredientes de la receta deben estar guardados en el catálogo.`,
      )
      continue
    }
    if (
      !Number.isFinite(line.usedQuantity) ||
      line.usedQuantity <= 0 ||
      !isPurchaseUnit(line.usedUnit)
    ) {
      issues.push(`La cantidad usada de «${linked.name}» no es válida.`)
      continue
    }
    if (!areUnitsCompatible(line.usedUnit, linked.purchaseUnit)) {
      issues.push(
        `La unidad usada de «${linked.name}» no es compatible con su unidad de compra.`,
      )
      continue
    }

    const baseQuantity = toBaseUnit(line.usedQuantity, line.usedUnit)
    const existing = needed.get(linked.id)
    if (existing) {
      existing.baseQuantity += baseQuantity
    } else {
      needed.set(linked.id, {
        name: linked.name,
        usedQuantity: line.usedQuantity,
        usedUnit: line.usedUnit,
        baseQuantity,
        dimension: unitDimension(linked.purchaseUnit),
      })
    }
    items.push({
      ingredientId: linked.id,
      name: linked.name,
      usedQuantity: line.usedQuantity,
      usedUnit: line.usedUnit,
    })
  }

  for (const [ingredientId, requirement] of needed) {
    const availableBase = stock.get(ingredientId)?.availableBase ?? 0
    requirements.push({
      ingredientId,
      name: requirement.name,
      usedQuantity: requirement.usedQuantity,
      usedUnit: requirement.usedUnit,
      baseQuantity: requirement.baseQuantity,
      availableBase,
      dimension: requirement.dimension,
    })
  }

  if (issues.length > 0) {
    return {
      ok: false,
      error: issues[0],
      issues,
      missing: [],
      requirements,
    }
  }

  const missing: MissingStock[] = []
  for (const requirement of requirements) {
    if (
      requirement.availableBase + STOCK_EPSILON <
      requirement.baseQuantity
    ) {
      missing.push({
        ingredientId: requirement.ingredientId,
        name: requirement.name,
        neededBase: requirement.baseQuantity,
        availableBase: Math.max(0, requirement.availableBase),
        dimension: requirement.dimension,
      })
    }
  }

  if (missing.length > 0) {
    return {
      ok: false,
      error: 'No hay existencias suficientes para preparar esta receta.',
      issues: [],
      missing,
      requirements,
    }
  }

  return { ok: true, items, requirements }
}
