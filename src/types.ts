export type PurchaseUnit = 'kg' | 'g' | 'l' | 'ml' | 'unit'

export type Dimension = 'mass' | 'volume' | 'count'

export interface Ingredient {
  id: string
  name: string
  purchaseQuantity: number
  purchaseUnit: PurchaseUnit
  purchasePrice: number
  createdAt: string
  updatedAt: string
}

export interface RecipeIngredient {
  id: string
  ingredientId: string | null
  name: string
  usedQuantity: number
  usedUnit: PurchaseUnit
  purchaseQuantitySnapshot: number
  purchaseUnitSnapshot: PurchaseUnit
  purchasePriceSnapshot: number
}

export interface AdditionalCost {
  id: string
  description: string
  amount: number
}

export interface Recipe {
  id: string
  name: string
  yieldQuantity: number
  salePricePerUnit: number | null
  ingredients: RecipeIngredient[]
  additionalCosts: AdditionalCost[]
  createdAt: string
  updatedAt: string
}

export interface Purchase {
  id: string
  ingredientId: string
  ingredientName: string
  supplier: string
  purchaseDate: string
  detail: string
  quantity: number
  unit: PurchaseUnit
  totalPrice: number
  createdAt: string
  updatedAt: string
}

export interface ProductionItem {
  ingredientId: string
  name: string
  usedQuantity: number
  usedUnit: PurchaseUnit
}

export interface ProductionRecord {
  id: string
  recipeId: string | null
  recipeName: string
  note: string
  preparedAt: string
  items: ProductionItem[]
}

export interface AppData {
  ingredients: Ingredient[]
  recipes: Recipe[]
  purchases: Purchase[]
  productions: ProductionRecord[]
}

export interface Backup {
  app: 'DulceCostos'
  schemaVersion: 1
  exportedAt: string
  ingredients: Ingredient[]
  recipes: Recipe[]
  purchases: Purchase[]
  productions: ProductionRecord[]
}
