import type {
  AdditionalCost,
  Ingredient,
  Recipe,
  RecipeIngredient,
} from '../types'
import { areUnitsCompatible, isPurchaseUnit, toBaseUnit } from './units'

export interface LineCostResult {
  lineId: string
  name: string
  status: 'ok' | 'incomplete'
  cost: number | null
  message: string | null
  source: 'catalog' | 'independent'
}

export interface RecipeCalculation {
  lines: LineCostResult[]
  ingredientsComplete: boolean
  totalIngredients: number | null
  additionalCostsComplete: boolean
  totalAdditionalCosts: number | null
  totalProduction: number | null
  yieldValid: boolean
  yieldQuantity: number | null
  costPerUnit: number | null
  hasSalePrice: boolean
  salePricePerUnit: number | null
  profitPerUnit: number | null
  profitTotal: number | null
  marginPercent: number | null
  isLoss: boolean
  lossPerUnit: number | null
  targetMarginValid: boolean
  targetMarginPercent: number | null
  suggestedPrice: number | null
}

function isPositiveFinite(value: number | null | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

function isNonNegativeFinite(value: number | null | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

/** Resuelve los datos de compra vigentes de una línea de receta. */
export function resolvePurchaseData(
  line: RecipeIngredient,
  catalog: Ingredient[],
): {
  purchaseQuantity: number
  purchaseUnit: RecipeIngredient['purchaseUnitSnapshot']
  purchasePrice: number
  source: 'catalog' | 'independent'
} {
  const linked = line.ingredientId
    ? catalog.find((ingredient) => ingredient.id === line.ingredientId)
    : undefined
  if (linked) {
    return {
      purchaseQuantity: linked.purchaseQuantity,
      purchaseUnit: linked.purchaseUnit,
      purchasePrice: linked.purchasePrice,
      source: 'catalog',
    }
  }
  return {
    purchaseQuantity: line.purchaseQuantitySnapshot,
    purchaseUnit: line.purchaseUnitSnapshot,
    purchasePrice: line.purchasePriceSnapshot,
    source: 'independent',
  }
}

export function calculateLineCost(
  line: RecipeIngredient,
  catalog: Ingredient[],
): LineCostResult {
  const purchase = resolvePurchaseData(line, catalog)
  const base = {
    lineId: line.id,
    name: line.name,
    source: purchase.source,
  }

  if (!isPositiveFinite(line.usedQuantity)) {
    return {
      ...base,
      status: 'incomplete',
      cost: null,
      message: 'La cantidad utilizada debe ser mayor que cero.',
    }
  }
  if (!isPurchaseUnit(line.usedUnit) || !isPurchaseUnit(purchase.purchaseUnit)) {
    return {
      ...base,
      status: 'incomplete',
      cost: null,
      message: 'La unidad no es válida.',
    }
  }
  if (!areUnitsCompatible(line.usedUnit, purchase.purchaseUnit)) {
    return {
      ...base,
      status: 'incomplete',
      cost: null,
      message:
        'La unidad usada no es compatible con la unidad de compra del ingrediente.',
    }
  }
  if (!isPositiveFinite(purchase.purchaseQuantity)) {
    return {
      ...base,
      status: 'incomplete',
      cost: null,
      message: 'La cantidad comprada debe ser mayor que cero.',
    }
  }
  if (!isNonNegativeFinite(purchase.purchasePrice)) {
    return {
      ...base,
      status: 'incomplete',
      cost: null,
      message: 'El precio de compra no es válido.',
    }
  }

  const purchaseBase = toBaseUnit(
    purchase.purchaseQuantity,
    purchase.purchaseUnit,
  )
  const usedBase = toBaseUnit(line.usedQuantity, line.usedUnit)
  const cost = (purchase.purchasePrice / purchaseBase) * usedBase

  return { ...base, status: 'ok', cost, message: null }
}

function sumAdditionalCosts(costs: AdditionalCost[]): {
  complete: boolean
  total: number | null
} {
  let total = 0
  for (const cost of costs) {
    if (!isNonNegativeFinite(cost.amount)) {
      return { complete: false, total: null }
    }
    total += cost.amount
  }
  return { complete: true, total }
}

/**
 * Calcula todos los indicadores de una receta.
 * Devuelve null en los totales que dependan de datos inválidos o incompletos,
 * para no mostrar resultados engañosos. No redondea valores intermedios.
 */
export function calculateRecipe(
  recipe: Recipe,
  catalog: Ingredient[],
  targetMarginPercent: number | null = null,
): RecipeCalculation {
  const lines = recipe.ingredients.map((line) => calculateLineCost(line, catalog))
  const ingredientsComplete = lines.every((line) => line.status === 'ok')
  const totalIngredients = ingredientsComplete
    ? lines.reduce((sum, line) => sum + (line.cost ?? 0), 0)
    : null

  const additional = sumAdditionalCosts(recipe.additionalCosts)
  const totalProduction =
    totalIngredients !== null && additional.total !== null
      ? totalIngredients + additional.total
      : null

  const yieldValid = isPositiveFinite(recipe.yieldQuantity)
  const costPerUnit =
    totalProduction !== null && yieldValid
      ? totalProduction / recipe.yieldQuantity
      : null

  const salePricePerUnit = isNonNegativeFinite(recipe.salePricePerUnit)
    ? recipe.salePricePerUnit
    : null
  const hasSalePrice = salePricePerUnit !== null

  const profitPerUnit =
    costPerUnit !== null && salePricePerUnit !== null
      ? salePricePerUnit - costPerUnit
      : null
  const profitTotal =
    profitPerUnit !== null &&
    salePricePerUnit !== null &&
    yieldValid &&
    totalProduction !== null
      ? salePricePerUnit * recipe.yieldQuantity - totalProduction
      : null
  const marginPercent =
    profitPerUnit !== null && salePricePerUnit !== null && salePricePerUnit > 0
      ? (profitPerUnit / salePricePerUnit) * 100
      : null
  const isLoss = profitPerUnit !== null && profitPerUnit < 0
  const lossPerUnit = isLoss && profitPerUnit !== null ? -profitPerUnit : null

  const targetMarginValid =
    typeof targetMarginPercent === 'number' &&
    Number.isFinite(targetMarginPercent) &&
    targetMarginPercent >= 0 &&
    targetMarginPercent < 100
  const suggestedPrice =
    targetMarginValid && costPerUnit !== null
      ? costPerUnit / (1 - targetMarginPercent / 100)
      : null

  return {
    lines,
    ingredientsComplete,
    totalIngredients,
    additionalCostsComplete: additional.complete,
    totalAdditionalCosts: additional.total,
    totalProduction,
    yieldValid,
    yieldQuantity: yieldValid ? recipe.yieldQuantity : null,
    costPerUnit,
    hasSalePrice,
    salePricePerUnit,
    profitPerUnit,
    profitTotal,
    marginPercent,
    isLoss,
    lossPerUnit,
    targetMarginValid,
    targetMarginPercent,
    suggestedPrice,
  }
}
