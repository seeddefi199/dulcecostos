import { describe, expect, it } from 'vitest'
import type { Ingredient, Recipe, RecipeIngredient } from '../types'
import {
  calculateLineCost,
  calculateRecipe,
  resolvePurchaseData,
} from './calculations'
import { formatBs, formatDecimal, formatPercent } from './format'
import { areUnitsCompatible, toBaseUnit } from './units'

function makeIngredient(overrides: Partial<Ingredient> = {}): Ingredient {
  return {
    id: 'ing-1',
    name: 'Azúcar',
    purchaseQuantity: 1,
    purchaseUnit: 'kg',
    purchasePrice: 10,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

function makeLine(overrides: Partial<RecipeIngredient> = {}): RecipeIngredient {
  return {
    id: 'line-1',
    ingredientId: 'ing-1',
    name: 'Azúcar',
    usedQuantity: 200,
    usedUnit: 'g',
    purchaseQuantitySnapshot: 1,
    purchaseUnitSnapshot: 'kg',
    purchasePriceSnapshot: 10,
    ...overrides,
  }
}

function makeRecipe(overrides: Partial<Recipe> = {}): Recipe {
  return {
    id: 'rec-1',
    name: 'Receta de prueba',
    yieldQuantity: 12,
    salePricePerUnit: null,
    ingredients: [],
    additionalCosts: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

describe('unidades', () => {
  it('acepta solo unidades de la misma dimensión', () => {
    expect(areUnitsCompatible('kg', 'g')).toBe(true)
    expect(areUnitsCompatible('l', 'ml')).toBe(true)
    expect(areUnitsCompatible('unit', 'unit')).toBe(true)
    expect(areUnitsCompatible('kg', 'ml')).toBe(false)
    expect(areUnitsCompatible('g', 'unit')).toBe(false)
    expect(areUnitsCompatible('l', 'g')).toBe(false)
  })

  it('convierte a unidad base', () => {
    expect(toBaseUnit(1, 'kg')).toBe(1000)
    expect(toBaseUnit(200, 'g')).toBe(200)
    expect(toBaseUnit(2, 'l')).toBe(2000)
    expect(toBaseUnit(250, 'ml')).toBe(250)
    expect(toBaseUnit(4, 'unit')).toBe(4)
  })
})

describe('costo de ingrediente utilizado', () => {
  it('Caso A: azúcar 1 kg por Bs 10, uso 200 g => Bs 2,00', () => {
    const result = calculateLineCost(makeLine(), [makeIngredient()])
    expect(result.status).toBe('ok')
    expect(result.cost).toBeCloseTo(2, 10)
    expect(formatBs(result.cost!)).toBe('Bs 2,00')
  })

  it('Caso B: chocolate 500 g por Bs 35, uso 200 g => Bs 14,00', () => {
    const ingredient = makeIngredient({
      id: 'ing-2',
      name: 'Chocolate',
      purchaseQuantity: 500,
      purchaseUnit: 'g',
      purchasePrice: 35,
    })
    const line = makeLine({
      id: 'line-2',
      ingredientId: 'ing-2',
      name: 'Chocolate',
      usedQuantity: 200,
      usedUnit: 'g',
    })
    const result = calculateLineCost(line, [ingredient])
    expect(result.status).toBe('ok')
    expect(result.cost).toBeCloseTo(14, 10)
    expect(formatBs(result.cost!)).toBe('Bs 14,00')
  })

  it('Caso C: 2 L por Bs 20, uso 250 ml => Bs 2,50', () => {
    const ingredient = makeIngredient({
      id: 'ing-3',
      name: 'Leche',
      purchaseQuantity: 2,
      purchaseUnit: 'l',
      purchasePrice: 20,
    })
    const line = makeLine({
      id: 'line-3',
      ingredientId: 'ing-3',
      name: 'Leche',
      usedQuantity: 250,
      usedUnit: 'ml',
    })
    const result = calculateLineCost(line, [ingredient])
    expect(result.status).toBe('ok')
    expect(result.cost).toBeCloseTo(2.5, 10)
  })

  it('Caso D: 30 unidades por Bs 15, uso 4 u => Bs 2,00', () => {
    const ingredient = makeIngredient({
      id: 'ing-4',
      name: 'Huevos',
      purchaseQuantity: 30,
      purchaseUnit: 'unit',
      purchasePrice: 15,
    })
    const line = makeLine({
      id: 'line-4',
      ingredientId: 'ing-4',
      name: 'Huevos',
      usedQuantity: 4,
      usedUnit: 'unit',
    })
    const result = calculateLineCost(line, [ingredient])
    expect(result.status).toBe('ok')
    expect(result.cost).toBeCloseTo(2, 10)
  })

  it('Caso E: unidades incompatibles devuelven error de validación sin costo', () => {
    const line = makeLine({ usedUnit: 'ml' })
    const result = calculateLineCost(line, [makeIngredient()])
    expect(result.status).toBe('incomplete')
    expect(result.cost).toBeNull()
    expect(result.message).toMatch(/compatible/i)
  })

  it('usa los datos actuales del catálogo aunque el snapshot sea viejo', () => {
    const ingredient = makeIngredient({ purchasePrice: 20 })
    const line = makeLine({ purchasePriceSnapshot: 10 })
    expect(resolvePurchaseData(line, [ingredient]).source).toBe('catalog')
    const result = calculateLineCost(line, [ingredient])
    expect(result.cost).toBeCloseTo(4, 10)
  })

  it('usa la copia independiente si el ingrediente ya no está en el catálogo', () => {
    const line = makeLine({
      ingredientId: null,
      purchaseQuantitySnapshot: 500,
      purchaseUnitSnapshot: 'g',
      purchasePriceSnapshot: 35,
      usedQuantity: 200,
      usedUnit: 'g',
    })
    const result = calculateLineCost(line, [])
    expect(result.source).toBe('independent')
    expect(result.status).toBe('ok')
    expect(result.cost).toBeCloseTo(14, 10)
  })

  it('rechaza cantidades inválidas y precios negativos', () => {
    expect(
      calculateLineCost(makeLine({ usedQuantity: 0 }), [makeIngredient()])
        .status,
    ).toBe('incomplete')
    expect(
      calculateLineCost(makeLine({ usedQuantity: -5 }), [makeIngredient()])
        .status,
    ).toBe('incomplete')
    const negativePrice = makeIngredient({ purchasePrice: -1 })
    expect(calculateLineCost(makeLine(), [negativePrice]).status).toBe(
      'incomplete',
    )
    expect(
      calculateLineCost(makeLine({ usedQuantity: Number.NaN }), [
        makeIngredient(),
      ]).status,
    ).toBe('incomplete')
  })
})

describe('receta completa', () => {
  const sugar = makeIngredient({
    id: 'sugar',
    name: 'Azúcar',
    purchaseQuantity: 1000,
    purchaseUnit: 'g',
    purchasePrice: 10,
  })
  const flour = makeIngredient({
    id: 'flour',
    name: 'Harina',
    purchaseQuantity: 1000,
    purchaseUnit: 'g',
    purchasePrice: 12,
  })
  const chocolate = makeIngredient({
    id: 'chocolate',
    name: 'Chocolate',
    purchaseQuantity: 500,
    purchaseUnit: 'g',
    purchasePrice: 35,
  })
  const butter = makeIngredient({
    id: 'butter',
    name: 'Mantequilla',
    purchaseQuantity: 200,
    purchaseUnit: 'g',
    purchasePrice: 18,
  })
  const catalog = [sugar, flour, chocolate, butter]

  const integralRecipe = makeRecipe({
    ingredients: [
      makeLine({
        id: 'l1',
        ingredientId: 'sugar',
        name: 'Azúcar',
        usedQuantity: 200,
        usedUnit: 'g',
      }),
      makeLine({
        id: 'l2',
        ingredientId: 'flour',
        name: 'Harina',
        usedQuantity: 150,
        usedUnit: 'g',
      }),
      makeLine({
        id: 'l3',
        ingredientId: 'chocolate',
        name: 'Chocolate',
        usedQuantity: 200,
        usedUnit: 'g',
      }),
      makeLine({
        id: 'l4',
        ingredientId: 'butter',
        name: 'Mantequilla',
        usedQuantity: 100,
        usedUnit: 'g',
      }),
    ],
    additionalCosts: [{ id: 'a1', description: 'Envases', amount: 6 }],
    yieldQuantity: 12,
    salePricePerUnit: 5,
  })

  it('Caso F: costo total y costo unitario', () => {
    const calc = calculateRecipe(integralRecipe, catalog)
    expect(calc.totalIngredients).toBeCloseTo(26.8, 10)
    expect(calc.totalAdditionalCosts).toBe(6)
    expect(calc.totalProduction).toBeCloseTo(32.8, 10)
    expect(calc.costPerUnit).toBeCloseTo(32.8 / 12, 10)
    expect(formatBs(calc.costPerUnit!)).toBe('Bs 2,73')
  })

  it('Caso G: ganancia y margen', () => {
    const calc = calculateRecipe(integralRecipe, catalog)
    expect(calc.profitTotal).toBeCloseTo(27.2, 10)
    expect(calc.profitPerUnit).toBeCloseTo(5 - 32.8 / 12, 10)
    expect(formatBs(calc.profitPerUnit!)).toBe('Bs 2,27')
    expect(calc.marginPercent).toBeCloseTo(45.3333333, 5)
    expect(formatPercent(calc.marginPercent!)).toBe('45,33%')
    expect(calc.isLoss).toBe(false)
  })

  it('Caso H: precio sugerido por margen objetivo', () => {
    const recipe = makeRecipe({
      ingredients: [
        makeLine({
          ingredientId: null,
          purchaseQuantitySnapshot: 1,
          purchaseUnitSnapshot: 'unit',
          purchasePriceSnapshot: 60,
          usedQuantity: 1,
          usedUnit: 'unit',
          name: 'Ingrediente',
        }),
      ],
      yieldQuantity: 12,
    })
    const calc = calculateRecipe(recipe, [], 40)
    expect(calc.costPerUnit).toBeCloseTo(5, 10)
    expect(calc.suggestedPrice).toBeCloseTo(5 / 0.6, 10)
    expect(formatBs(calc.suggestedPrice!)).toBe('Bs 8,33')
  })

  it('no muestra ganancia ni margen si no hay precio de venta', () => {
    const calc = calculateRecipe(
      { ...integralRecipe, salePricePerUnit: null },
      catalog,
      40,
    )
    expect(calc.hasSalePrice).toBe(false)
    expect(calc.profitPerUnit).toBeNull()
    expect(calc.profitTotal).toBeNull()
    expect(calc.marginPercent).toBeNull()
    expect(calc.costPerUnit).not.toBeNull()
    expect(calc.suggestedPrice).toBeCloseTo(32.8 / 12 / 0.6, 10)
  })

  it('advierte pérdida cuando el precio de venta es menor que el costo unitario', () => {
    const calc = calculateRecipe(
      { ...integralRecipe, salePricePerUnit: 2 },
      catalog,
    )
    expect(calc.isLoss).toBe(true)
    expect(calc.lossPerUnit).toBeCloseTo(32.8 / 12 - 2, 10)
    expect(calc.profitPerUnit).toBeLessThan(0)
  })

  it('precio de venta 0 no calcula margen pero sí marca pérdida', () => {
    const calc = calculateRecipe(
      { ...integralRecipe, salePricePerUnit: 0 },
      catalog,
    )
    expect(calc.hasSalePrice).toBe(true)
    expect(calc.marginPercent).toBeNull()
    expect(calc.isLoss).toBe(true)
  })

  it('con unidades producidas inválidas no calcula costo unitario', () => {
    const calc = calculateRecipe(
      { ...integralRecipe, yieldQuantity: 0 },
      catalog,
    )
    expect(calc.yieldValid).toBe(false)
    expect(calc.costPerUnit).toBeNull()
    expect(calc.profitPerUnit).toBeNull()
    expect(calc.totalProduction).toBeCloseTo(32.8, 10)
  })

  it('con un ingrediente incompleto no muestra totales engañosos', () => {
    const calc = calculateRecipe(
      {
        ...integralRecipe,
        ingredients: [
          ...integralRecipe.ingredients,
          makeLine({ id: 'bad', usedQuantity: 0 }),
        ],
      },
      catalog,
    )
    expect(calc.ingredientsComplete).toBe(false)
    expect(calc.totalIngredients).toBeNull()
    expect(calc.totalProduction).toBeNull()
    expect(calc.costPerUnit).toBeNull()
    expect(calc.profitTotal).toBeNull()
    expect(calc.suggestedPrice).toBeNull()
  })

  it('costos adicionales negativos invalidan el total', () => {
    const calc = calculateRecipe(
      {
        ...integralRecipe,
        additionalCosts: [{ id: 'a', description: 'Envases', amount: -1 }],
      },
      catalog,
    )
    expect(calc.additionalCostsComplete).toBe(false)
    expect(calc.totalAdditionalCosts).toBeNull()
    expect(calc.totalProduction).toBeNull()
  })

  it('valida el margen objetivo (0% permitido, 100% o más rechazado)', () => {
    expect(calculateRecipe(integralRecipe, catalog, 0).suggestedPrice).toBeCloseTo(
      32.8 / 12,
      10,
    )
    expect(calculateRecipe(integralRecipe, catalog, 100).suggestedPrice).toBeNull()
    expect(calculateRecipe(integralRecipe, catalog, 120).suggestedPrice).toBeNull()
    expect(calculateRecipe(integralRecipe, catalog, -5).suggestedPrice).toBeNull()
    expect(calculateRecipe(integralRecipe, catalog, null).suggestedPrice).toBeNull()
  })

  it('al cambiar el precio de un ingrediente del catálogo recalcula la receta', () => {
    const updatedCatalog = catalog.map((item) =>
      item.id === 'sugar' ? { ...item, purchasePrice: 20 } : item,
    )
    const calc = calculateRecipe(integralRecipe, updatedCatalog)
    // Azúcar pasa de Bs 2,00 a Bs 4,00 usados: 26,80 + 2,00 = 28,80
    expect(calc.totalIngredients).toBeCloseTo(28.8, 10)
  })
})

describe('formato', () => {
  it('formatea importes con coma decimal y punto de miles', () => {
    expect(formatDecimal(1234.5)).toBe('1.234,50')
    expect(formatDecimal(0)).toBe('0,00')
    expect(formatBs(2.733333)).toBe('Bs 2,73')
    expect(formatBs(-1.5)).toBe('Bs -1,50')
    expect(formatPercent(45.3333)).toBe('45,33%')
  })
})
