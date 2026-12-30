import { describe, expect, it } from 'vitest'
import type { AppData } from '../types'
import {
  createBackup,
  parseBackupText,
  validateBackupObject,
} from './backup'
import { STORAGE_KEY, loadFromStorage, saveToStorage } from './storage'

const sampleData: AppData = {
  ingredients: [
    {
      id: 'ing-1',
      name: 'Azúcar',
      purchaseQuantity: 1,
      purchaseUnit: 'kg',
      purchasePrice: 10,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ],
  recipes: [
    {
      id: 'rec-1',
      name: 'Brownies',
      yieldQuantity: 12,
      salePricePerUnit: 5,
      ingredients: [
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
      ],
      additionalCosts: [{ id: 'add-1', description: 'Envases', amount: 6 }],
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ],
  purchases: [
    {
      id: 'pur-1',
      ingredientId: 'ing-1',
      ingredientName: 'Azúcar',
      supplier: 'Mercado central',
      purchaseDate: '2026-04-20',
      detail: 'Bolsa de 1 kg',
      quantity: 2,
      unit: 'kg',
      totalPrice: 20,
      createdAt: '2026-04-20T12:00:00.000Z',
      updatedAt: '2026-04-20T12:00:00.000Z',
    },
  ],
  productions: [
    {
      id: 'prod-1',
      recipeId: 'rec-1',
      recipeName: 'Brownies',
      note: '',
      preparedAt: '2026-04-21T15:00:00.000Z',
      items: [
        {
          ingredientId: 'ing-1',
          name: 'Azúcar',
          usedQuantity: 200,
          usedUnit: 'g',
        },
      ],
    },
  ],
}

describe('respaldo JSON', () => {
  it('crea un respaldo con la estructura esperada', () => {
    const backup = createBackup(sampleData, new Date('2026-05-01T12:00:00.000Z'))
    expect(backup.app).toBe('DulceCostos')
    expect(backup.schemaVersion).toBe(1)
    expect(backup.exportedAt).toBe('2026-05-01T12:00:00.000Z')
    expect(backup.ingredients).toEqual(sampleData.ingredients)
    expect(backup.recipes).toEqual(sampleData.recipes)
    expect(backup.purchases).toEqual(sampleData.purchases)
    expect(backup.productions).toEqual(sampleData.productions)
  })

  it('acepta respaldos anteriores sin compras ni preparaciones', () => {
    const legacy = {
      app: 'DulceCostos',
      schemaVersion: 1,
      exportedAt: '2026-01-01T00:00:00.000Z',
      ingredients: sampleData.ingredients,
      recipes: [],
    }
    const result = validateBackupObject(legacy)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.data.purchases).toEqual([])
      expect(result.data.productions).toEqual([])
    }
  })

  it('rechaza compras o preparaciones con datos inválidos', () => {
    const base = createBackup(sampleData)
    expect(
      validateBackupObject({
        ...base,
        purchases: [{ ...sampleData.purchases[0], quantity: 0 }],
      }).ok,
    ).toBe(false)
    expect(
      validateBackupObject({
        ...base,
        purchases: [{ ...sampleData.purchases[0], purchaseDate: '20/04/2026' }],
      }).ok,
    ).toBe(false)
    expect(
      validateBackupObject({
        ...base,
        productions: [
          {
            ...sampleData.productions[0],
            items: [
              { ...sampleData.productions[0].items[0], usedUnit: 'litro' },
            ],
          },
        ],
      }).ok,
    ).toBe(false)
  })

  it('valida y conserva un respaldo correcto', () => {
    const backup = createBackup(sampleData)
    const result = validateBackupObject(backup)
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.data).toEqual(sampleData)
  })

  it('rechaza JSON inválido', () => {
    const result = parseBackupText('{ no es json')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toMatch(/JSON válido/)
  })

  it('rechaza app incorrecta, versión incorrecta o listas faltantes', () => {
    const base = createBackup(sampleData)
    expect(validateBackupObject({ ...base, app: 'OtraApp' }).ok).toBe(false)
    expect(validateBackupObject({ ...base, schemaVersion: 2 }).ok).toBe(false)
    expect(validateBackupObject({ ...base, recipes: null }).ok).toBe(false)
    expect(validateBackupObject(null).ok).toBe(false)
  })

  it('rechaza ingredientes o recetas con datos inválidos', () => {
    const base = createBackup(sampleData)
    expect(
      validateBackupObject({
        ...base,
        ingredients: [{ ...sampleData.ingredients[0], purchasePrice: -3 }],
      }).ok,
    ).toBe(false)
    expect(
      validateBackupObject({
        ...base,
        recipes: [{ ...sampleData.recipes[0], yieldQuantity: 0 }],
      }).ok,
    ).toBe(false)
    expect(
      validateBackupObject({
        ...base,
        recipes: [
          {
            ...sampleData.recipes[0],
            additionalCosts: [{ id: 'a', description: 'Envases', amount: -1 }],
          },
        ],
      }).ok,
    ).toBe(false)
    expect(
      validateBackupObject({
        ...base,
        recipes: [
          {
            ...sampleData.recipes[0],
            ingredients: [
              { ...sampleData.recipes[0].ingredients[0], purchaseUnitSnapshot: 'litro' },
            ],
          },
        ],
      }).ok,
    ).toBe(false)
  })
})

describe('almacenamiento local', () => {
  it('guarda y recupera los datos', () => {
    expect(saveToStorage(window.localStorage, sampleData)).toBe(true)
    const loaded = loadFromStorage(window.localStorage)
    expect(loaded.warning).toBeNull()
    expect(loaded.data).toEqual(sampleData)
  })

  it('devuelve datos vacíos sin aviso si no hay nada guardado', () => {
    const loaded = loadFromStorage(window.localStorage)
    expect(loaded.data).toEqual({
      ingredients: [],
      recipes: [],
      purchases: [],
      productions: [],
    })
    expect(loaded.warning).toBeNull()
  })

  it('maneja datos corruptos sin bloquear la aplicación', () => {
    window.localStorage.setItem(STORAGE_KEY, '{corrupto')
    const loaded = loadFromStorage(window.localStorage)
    expect(loaded.data).toEqual({
      ingredients: [],
      recipes: [],
      purchases: [],
      productions: [],
    })
    expect(loaded.warning).toMatch(/dañados/i)
  })

  it('omite elementos dañados y conserva los válidos', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ingredients: [
          sampleData.ingredients[0],
          { id: 'bad', name: '', purchaseQuantity: -1 },
        ],
        recipes: [sampleData.recipes[0], { id: 'bad-recipe' }],
      }),
    )
    const loaded = loadFromStorage(window.localStorage)
    expect(loaded.data.ingredients).toHaveLength(1)
    expect(loaded.data.recipes).toHaveLength(1)
    expect(loaded.warning).toMatch(/2 elemento/)
  })
})
