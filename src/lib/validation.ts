import type {
  AdditionalCost,
  AppData,
  Ingredient,
  ProductionItem,
  ProductionRecord,
  Purchase,
  Recipe,
  RecipeIngredient,
} from '../types'
import { isPurchaseUnit } from './units'

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

export function normalizeIngredient(raw: unknown): Ingredient | null {
  if (!isRecord(raw)) return null
  if (!isNonEmptyString(raw.id) || !isNonEmptyString(raw.name)) return null
  if (!isFiniteNumber(raw.purchaseQuantity) || raw.purchaseQuantity <= 0) {
    return null
  }
  if (!isPurchaseUnit(raw.purchaseUnit)) return null
  if (!isFiniteNumber(raw.purchasePrice) || raw.purchasePrice < 0) return null

  const createdAt =
    typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString()
  const updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : createdAt

  return {
    id: raw.id,
    name: raw.name.trim(),
    purchaseQuantity: raw.purchaseQuantity,
    purchaseUnit: raw.purchaseUnit,
    purchasePrice: raw.purchasePrice,
    createdAt,
    updatedAt,
  }
}

export function normalizeRecipeIngredient(
  raw: unknown,
): RecipeIngredient | null {
  if (!isRecord(raw)) return null
  if (!isNonEmptyString(raw.id) || !isNonEmptyString(raw.name)) return null
  if (raw.ingredientId !== null && !isNonEmptyString(raw.ingredientId)) {
    return null
  }
  if (!isFiniteNumber(raw.usedQuantity) || raw.usedQuantity <= 0) return null
  if (!isPurchaseUnit(raw.usedUnit)) return null
  if (
    !isFiniteNumber(raw.purchaseQuantitySnapshot) ||
    raw.purchaseQuantitySnapshot <= 0
  ) {
    return null
  }
  if (!isPurchaseUnit(raw.purchaseUnitSnapshot)) return null
  if (
    !isFiniteNumber(raw.purchasePriceSnapshot) ||
    raw.purchasePriceSnapshot < 0
  ) {
    return null
  }

  return {
    id: raw.id,
    ingredientId: raw.ingredientId ?? null,
    name: raw.name.trim(),
    usedQuantity: raw.usedQuantity,
    usedUnit: raw.usedUnit,
    purchaseQuantitySnapshot: raw.purchaseQuantitySnapshot,
    purchaseUnitSnapshot: raw.purchaseUnitSnapshot,
    purchasePriceSnapshot: raw.purchasePriceSnapshot,
  }
}

export function normalizeAdditionalCost(raw: unknown): AdditionalCost | null {
  if (!isRecord(raw)) return null
  if (!isNonEmptyString(raw.id) || !isNonEmptyString(raw.description)) {
    return null
  }
  if (!isFiniteNumber(raw.amount) || raw.amount < 0) return null
  return {
    id: raw.id,
    description: raw.description.trim(),
    amount: raw.amount,
  }
}

export function normalizeRecipe(raw: unknown): Recipe | null {
  if (!isRecord(raw)) return null
  if (!isNonEmptyString(raw.id) || !isNonEmptyString(raw.name)) return null
  if (!isFiniteNumber(raw.yieldQuantity) || raw.yieldQuantity <= 0) return null
  if (
    raw.salePricePerUnit !== null &&
    raw.salePricePerUnit !== undefined &&
    (!isFiniteNumber(raw.salePricePerUnit) || raw.salePricePerUnit < 0)
  ) {
    return null
  }
  if (!Array.isArray(raw.ingredients) || !Array.isArray(raw.additionalCosts)) {
    return null
  }

  const ingredients: RecipeIngredient[] = []
  for (const item of raw.ingredients) {
    const normalized = normalizeRecipeIngredient(item)
    if (!normalized) return null
    ingredients.push(normalized)
  }

  const additionalCosts: AdditionalCost[] = []
  for (const item of raw.additionalCosts) {
    const normalized = normalizeAdditionalCost(item)
    if (!normalized) return null
    additionalCosts.push(normalized)
  }

  const createdAt =
    typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString()
  const updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : createdAt

  return {
    id: raw.id,
    name: raw.name.trim(),
    yieldQuantity: raw.yieldQuantity,
    salePricePerUnit:
      raw.salePricePerUnit === undefined ? null : raw.salePricePerUnit,
    ingredients,
    additionalCosts,
    createdAt,
    updatedAt,
  }
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export function normalizePurchase(raw: unknown): Purchase | null {
  if (!isRecord(raw)) return null
  if (!isNonEmptyString(raw.id) || !isNonEmptyString(raw.ingredientId)) {
    return null
  }
  if (!isNonEmptyString(raw.ingredientName)) return null
  if (!isNonEmptyString(raw.supplier)) return null
  if (typeof raw.purchaseDate !== 'string' || !DATE_PATTERN.test(raw.purchaseDate)) {
    return null
  }
  if (raw.detail !== undefined && typeof raw.detail !== 'string') return null
  if (!isFiniteNumber(raw.quantity) || raw.quantity <= 0) return null
  if (!isPurchaseUnit(raw.unit)) return null
  if (!isFiniteNumber(raw.totalPrice) || raw.totalPrice < 0) return null

  const createdAt =
    typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString()
  const updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : createdAt

  return {
    id: raw.id,
    ingredientId: raw.ingredientId,
    ingredientName: raw.ingredientName.trim(),
    supplier: raw.supplier.trim(),
    purchaseDate: raw.purchaseDate,
    detail: typeof raw.detail === 'string' ? raw.detail.trim() : '',
    quantity: raw.quantity,
    unit: raw.unit,
    totalPrice: raw.totalPrice,
    createdAt,
    updatedAt,
  }
}

export function normalizeProductionItem(raw: unknown): ProductionItem | null {
  if (!isRecord(raw)) return null
  if (!isNonEmptyString(raw.ingredientId) || !isNonEmptyString(raw.name)) {
    return null
  }
  if (!isFiniteNumber(raw.usedQuantity) || raw.usedQuantity <= 0) return null
  if (!isPurchaseUnit(raw.usedUnit)) return null
  return {
    ingredientId: raw.ingredientId,
    name: raw.name.trim(),
    usedQuantity: raw.usedQuantity,
    usedUnit: raw.usedUnit,
  }
}

export function normalizeProductionRecord(
  raw: unknown,
): ProductionRecord | null {
  if (!isRecord(raw)) return null
  if (!isNonEmptyString(raw.id) || !isNonEmptyString(raw.recipeName)) {
    return null
  }
  if (
    raw.recipeId !== null &&
    raw.recipeId !== undefined &&
    !isNonEmptyString(raw.recipeId)
  ) {
    return null
  }
  if (raw.note !== undefined && typeof raw.note !== 'string') return null
  if (typeof raw.preparedAt !== 'string' || raw.preparedAt.trim() === '') {
    return null
  }
  if (!Array.isArray(raw.items) || raw.items.length === 0) return null

  const items: ProductionItem[] = []
  for (const item of raw.items) {
    const normalized = normalizeProductionItem(item)
    if (!normalized) return null
    items.push(normalized)
  }

  return {
    id: raw.id,
    recipeId: raw.recipeId ?? null,
    recipeName: raw.recipeName.trim(),
    note: typeof raw.note === 'string' ? raw.note.trim() : '',
    preparedAt: raw.preparedAt,
    items,
  }
}

export interface NormalizeResult {
  data: AppData
  issues: string[]
}

/**
 * Normaliza datos locales guardados: omite elementos dañados sin bloquear
 * toda la aplicación y describe los problemas encontrados.
 * Las colecciones nuevas (compras y preparaciones) son opcionales para
 * seguir leyendo datos guardados de versiones anteriores.
 */
export function normalizeAppData(raw: unknown): NormalizeResult {
  const issues: string[] = []
  const empty = (): AppData => ({
    ingredients: [],
    recipes: [],
    purchases: [],
    productions: [],
  })
  if (!isRecord(raw)) {
    return {
      data: empty(),
      issues: ['La estructura de los datos guardados no es válida.'],
    }
  }

  const ingredients: Ingredient[] = []
  if (Array.isArray(raw.ingredients)) {
    raw.ingredients.forEach((item, index) => {
      const normalized = normalizeIngredient(item)
      if (normalized) ingredients.push(normalized)
      else issues.push(`Ingrediente #${index + 1} omitido por estar dañado.`)
    })
  } else {
    issues.push('La lista de ingredientes guardada no es válida.')
  }

  const recipes: Recipe[] = []
  if (Array.isArray(raw.recipes)) {
    raw.recipes.forEach((item, index) => {
      const normalized = normalizeRecipe(item)
      if (normalized) recipes.push(normalized)
      else issues.push(`Receta #${index + 1} omitida por estar dañada.`)
    })
  } else {
    issues.push('La lista de recetas guardada no es válida.')
  }

  const purchases: Purchase[] = []
  if (raw.purchases !== undefined) {
    if (Array.isArray(raw.purchases)) {
      raw.purchases.forEach((item, index) => {
        const normalized = normalizePurchase(item)
        if (normalized) purchases.push(normalized)
        else issues.push(`Compra #${index + 1} omitida por estar dañada.`)
      })
    } else {
      issues.push('La lista de compras guardada no es válida.')
    }
  }

  const productions: ProductionRecord[] = []
  if (raw.productions !== undefined) {
    if (Array.isArray(raw.productions)) {
      raw.productions.forEach((item, index) => {
        const normalized = normalizeProductionRecord(item)
        if (normalized) productions.push(normalized)
        else issues.push(`Preparación #${index + 1} omitida por estar dañada.`)
      })
    } else {
      issues.push('La lista de preparaciones guardada no es válida.')
    }
  }

  return {
    data: { ingredients, recipes, purchases, productions },
    issues,
  }
}
