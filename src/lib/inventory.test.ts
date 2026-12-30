import { describe, expect, it } from 'vitest'
import type {
  AppData,
  Ingredient,
  ProductionRecord,
  Purchase,
  Recipe,
} from '../types'
import {
  computeStock,
  formatBaseQuantity,
  planProduction,
} from './inventory'

const baseDate = '2026-01-01T00:00:00.000Z'

function makeIngredient(overrides: Partial<Ingredient> = {}): Ingredient {
  return {
    id: 'ing-1',
    name: 'Azúcar',
    purchaseQuantity: 1,
    purchaseUnit: 'kg',
    purchasePrice: 10,
    createdAt: baseDate,
    updatedAt: baseDate,
    ...overrides,
  }
}

function makePurchase(overrides: Partial<Purchase> = {}): Purchase {
  return {
    id: 'pur-1',
    ingredientId: 'ing-1',
    ingredientName: 'Azúcar',
    supplier: 'Mercado central',
    purchaseDate: '2026-04-20',
    detail: '',
    quantity: 1,
    unit: 'kg',
    totalPrice: 10,
    createdAt: baseDate,
    updatedAt: baseDate,
    ...overrides,
  }
}

function makeProduction(
  items: ProductionRecord['items'],
  overrides: Partial<ProductionRecord> = {},
): ProductionRecord {
  return {
    id: 'prod-1',
    recipeId: 'rec-1',
    recipeName: 'Brownies',
    note: '',
    preparedAt: '2026-04-21T15:00:00.000Z',
    items,
    ...overrides,
  }
}

function makeRecipe(
  ingredients: Recipe['ingredients'],
  overrides: Partial<Recipe> = {},
): Recipe {
  return {
    id: 'rec-1',
    name: 'Brownies',
    yieldQuantity: 12,
    salePricePerUnit: null,
    ingredients,
    additionalCosts: [],
    createdAt: baseDate,
    updatedAt: baseDate,
    ...overrides,
  }
}

const sugar = makeIngredient()

describe('existencias (compras menos consumos)', () => {
  it('suma compras en unidades compatibles y resta consumos en unidad base', () => {
    const stock = computeStock(
      [
        makePurchase({ id: 'p1', quantity: 1, unit: 'kg', totalPrice: 10 }),
        makePurchase({ id: 'p2', quantity: 500, unit: 'g', totalPrice: 6 }),
      ],
      [
        makeProduction([
          { ingredientId: 'ing-1', name: 'Azúcar', usedQuantity: 200, usedUnit: 'g' },
        ]),
      ],
    )
    const sugarStock = stock.get('ing-1')!
    expect(sugarStock.purchasedBase).toBe(1500)
    expect(sugarStock.consumedBase).toBe(200)
    expect(sugarStock.availableBase).toBe(1300)
    expect(sugarStock.totalSpent).toBe(16)
    expect(sugarStock.averageCostPerBase).toBeCloseTo(16 / 1500, 10)
    expect(sugarStock.remainingValue).toBeCloseTo((16 / 1500) * 1300, 10)
  })

  it('maneja volumen y unidades sueltas sin mezclar dimensiones', () => {
    const stock = computeStock(
      [
        makePurchase({
          id: 'p1',
          ingredientId: 'milk',
          ingredientName: 'Leche',
          quantity: 2,
          unit: 'l',
          totalPrice: 20,
        }),
        makePurchase({
          id: 'p2',
          ingredientId: 'box',
          ingredientName: 'Caja',
          quantity: 3,
          unit: 'unit',
          totalPrice: 9,
        }),
      ],
      [
        makeProduction([
          { ingredientId: 'milk', name: 'Leche', usedQuantity: 250, usedUnit: 'ml' },
          { ingredientId: 'box', name: 'Caja', usedQuantity: 1, usedUnit: 'unit' },
        ]),
      ],
    )
    expect(stock.get('milk')!.availableBase).toBe(1750)
    expect(stock.get('box')!.availableBase).toBe(2)
    expect(stock.get('box')!.remainingValue).toBe(6)
  })

  it('ignora compras con datos no finitos o no positivos', () => {
    const stock = computeStock(
      [
        makePurchase({ id: 'bad', quantity: Number.NaN, unit: 'kg' }),
        makePurchase({ id: 'ok', quantity: 1, unit: 'kg' }),
      ],
      [],
    )
    expect(stock.get('ing-1')!.purchasedBase).toBe(1000)
  })

  it('muestra el valor del sobrante en cero si no queda nada', () => {
    const stock = computeStock(
      [makePurchase({ quantity: 1, unit: 'kg', totalPrice: 10 })],
      [
        makeProduction([
          { ingredientId: 'ing-1', name: 'Azúcar', usedQuantity: 1, usedUnit: 'kg' },
        ]),
      ],
    )
    expect(stock.get('ing-1')!.availableBase).toBe(0)
    expect(stock.get('ing-1')!.remainingValue).toBe(0)
  })
})

describe('planificar preparaciones', () => {
  it('permite preparar si hay existencias y calcula el consumo', () => {
    const data: AppData = {
      ingredients: [sugar],
      recipes: [],
      purchases: [
        makePurchase({ quantity: 2, unit: 'kg', totalPrice: 20 }),
      ],
      productions: [],
    }
    const recipe = makeRecipe([
      {
        id: 'line-1',
        ingredientId: 'ing-1',
        name: 'Azúcar',
        usedQuantity: 200,
        usedUnit: 'g',
        purchaseQuantitySnapshot: 1,
        purchaseUnitSnapshot: 'kg',
        purchasePriceSnapshot: 10,
      },
      {
        id: 'line-2',
        ingredientId: 'ing-1',
        name: 'Azúcar',
        usedQuantity: 300,
        usedUnit: 'g',
        purchaseQuantitySnapshot: 1,
        purchaseUnitSnapshot: 'kg',
        purchasePriceSnapshot: 10,
      },
    ])
    const plan = planProduction(recipe, data.ingredients, data)
    expect(plan.ok).toBe(true)
    if (plan.ok) {
      expect(plan.items).toHaveLength(2)
      expect(plan.requirements).toHaveLength(1)
      expect(plan.requirements[0].baseQuantity).toBe(500)
      expect(plan.requirements[0].availableBase).toBe(2000)
    }
  })

  it('rechaza la preparación si falta existencia e indica cuánto falta', () => {
    const data: AppData = {
      ingredients: [sugar],
      recipes: [],
      purchases: [makePurchase({ quantity: 100, unit: 'g', totalPrice: 2 })],
      productions: [],
    }
    const recipe = makeRecipe([
      {
        id: 'line-1',
        ingredientId: 'ing-1',
        name: 'Azúcar',
        usedQuantity: 200,
        usedUnit: 'g',
        purchaseQuantitySnapshot: 1,
        purchaseUnitSnapshot: 'kg',
        purchasePriceSnapshot: 10,
      },
    ])
    const plan = planProduction(recipe, data.ingredients, data)
    expect(plan.ok).toBe(false)
    if (!plan.ok) {
      expect(plan.error).toMatch(/existencias suficientes/i)
      expect(plan.missing).toHaveLength(1)
      expect(plan.missing[0]).toMatchObject({
        ingredientId: 'ing-1',
        neededBase: 200,
        availableBase: 100,
        dimension: 'mass',
      })
    }
  })

  it('rechaza líneas que no están en el catálogo', () => {
    const data: AppData = {
      ingredients: [sugar],
      recipes: [],
      purchases: [],
      productions: [],
    }
    const recipe = makeRecipe([
      {
        id: 'line-1',
        ingredientId: null,
        name: 'Esencia',
        usedQuantity: 5,
        usedUnit: 'ml',
        purchaseQuantitySnapshot: 100,
        purchaseUnitSnapshot: 'ml',
        purchasePriceSnapshot: 8,
      },
    ])
    const plan = planProduction(recipe, data.ingredients, data)
    expect(plan.ok).toBe(false)
    if (!plan.ok) {
      expect(plan.error).toMatch(/no está en tu catálogo/i)
      expect(plan.issues).toHaveLength(1)
    }
  })

  it('rechaza recetas sin ingredientes', () => {
    const data: AppData = {
      ingredients: [sugar],
      recipes: [],
      purchases: [],
      productions: [],
    }
    const plan = planProduction(makeRecipe([]), data.ingredients, data)
    expect(plan.ok).toBe(false)
  })
})

describe('formato de cantidades en unidad base', () => {
  it('formatea masa, volumen y unidades', () => {
    expect(formatBaseQuantity(500, 'mass')).toBe('500,00 g')
    expect(formatBaseQuantity(1500, 'mass')).toBe('1,50 kg')
    expect(formatBaseQuantity(250, 'volume')).toBe('250,00 ml')
    expect(formatBaseQuantity(2000, 'volume')).toBe('2,00 L')
    expect(formatBaseQuantity(3, 'count')).toBe('3,00 u')
  })
})
