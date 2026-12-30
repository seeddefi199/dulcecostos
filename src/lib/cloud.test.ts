import { describe, expect, it, vi } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { AppData, Ingredient, Recipe } from '../types'
import { describeAuthError, isValidEmail } from './authErrors'
import {
  CLOUD_COLLECTIONS,
  checkEmailAccess,
  describeCloudError,
  diffData,
  hasAnyData,
  parseCloudRows,
} from './cloud'

const EMPTY: AppData = {
  ingredients: [],
  recipes: [],
  purchases: [],
  productions: [],
}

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

function makeRecipe(overrides: Partial<Recipe> = {}): Recipe {
  return {
    id: 'rec-1',
    name: 'Brownie',
    yieldQuantity: 12,
    salePricePerUnit: null,
    ingredients: [],
    additionalCosts: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

describe('diffData', () => {
  it('no devuelve cambios cuando ambos estados son iguales', () => {
    const data: AppData = {
      ...EMPTY,
      ingredients: [makeIngredient()],
      recipes: [makeRecipe()],
    }
    expect(diffData(data, structuredClone(data))).toEqual([])
  })

  it('detecta altas, ediciones, cambios de posición y bajas', () => {
    const first = makeIngredient({ id: 'a', name: 'Harina' })
    const second = makeIngredient({ id: 'b', name: 'Azúcar' })
    const edited = makeIngredient({ id: 'b', name: 'Azúcar rubia' })
    const added = makeIngredient({ id: 'c', name: 'Mantequilla' })

    const prev: AppData = { ...EMPTY, ingredients: [first, second] }
    const next: AppData = { ...EMPTY, ingredients: [edited, first, added] }

    const changes = diffData(prev, next)
    expect(changes).toHaveLength(1)
    expect(changes[0].collection).toBe('ingredients')
    expect(changes[0].deletes).toEqual([])
    expect(changes[0].upserts.map((item) => item.id)).toEqual(['b', 'a', 'c'])
    expect(changes[0].upserts[0].data).toEqual(edited)
    expect(changes[0].upserts.map((item) => item.sortOrder)).toEqual([0, 1, 2])
  })

  it('detecta bajas por colección sin tocar las demás', () => {
    const keep = makeRecipe({ id: 'r1' })
    const remove = makeRecipe({ id: 'r2', name: 'Torta' })
    const prev: AppData = { ...EMPTY, recipes: [keep, remove] }
    const next: AppData = { ...EMPTY, recipes: [keep] }

    const changes = diffData(prev, next)
    expect(changes).toHaveLength(1)
    expect(changes[0].collection).toBe('recipes')
    expect(changes[0].deletes).toEqual(['r2'])
    expect(changes[0].upserts).toEqual([])
  })

  it('incluye las cuatro colecciones cuando todas cambian', () => {
    const next: AppData = {
      ingredients: [makeIngredient({ id: 'i1' })],
      recipes: [makeRecipe({ id: 'r1' })],
      purchases: [
        {
          id: 'p1',
          ingredientId: 'i1',
          ingredientName: 'Azúcar',
          supplier: 'Tienda',
          purchaseDate: '2026-01-02',
          detail: '',
          quantity: 2,
          unit: 'kg',
          totalPrice: 20,
          createdAt: '2026-01-02T00:00:00.000Z',
          updatedAt: '2026-01-02T00:00:00.000Z',
        },
      ],
      productions: [
        {
          id: 'pr1',
          recipeId: 'r1',
          recipeName: 'Brownie',
          note: '',
          preparedAt: '2026-01-03T00:00:00.000Z',
          items: [
            {
              ingredientId: 'i1',
              name: 'Azúcar',
              usedQuantity: 100,
              usedUnit: 'g',
            },
          ],
        },
      ],
    }

    const changes = diffData(EMPTY, next)
    expect(changes.map((change) => change.collection)).toEqual([
      ...CLOUD_COLLECTIONS,
    ])
  })
})

describe('parseCloudRows', () => {
  it('ordena por sort_order y omite registros dañados', () => {
    const rows = [
      { id: 'b', sort_order: 1, data: { ...makeIngredient({ id: 'b', name: 'Azúcar' }) } },
      { id: 'roto', sort_order: 2, data: { id: 'roto', name: 'No válido' } },
      { id: 'a', sort_order: 0, data: { ...makeIngredient({ id: 'a', name: 'Harina' }) } },
      { id: 'c', sort_order: 3, data: { ...makeIngredient({ id: 'c', name: 'Café' }) } },
      null,
    ]

    const result = parseCloudRows('ingredients', rows)
    expect(result.items.map((item) => item.id)).toEqual(['a', 'b', 'c'])
    expect(result.issues).toHaveLength(2)
  })

  it('omite un registro cuyo id no coincide con su data', () => {
    const result = parseCloudRows('ingredients', [
      {
        id: 'otro',
        sort_order: 0,
        data: { ...makeIngredient({ id: 'ing-1' }) },
      },
    ])
    expect(result.items).toEqual([])
    expect(result.issues).toHaveLength(1)
  })

  it('acepta filas vacías sin problemas', () => {
    expect(parseCloudRows('recipes', [])).toEqual({ items: [], issues: [] })
  })
})

describe('hasAnyData', () => {
  it('indica si existe algo que migrar', () => {
    expect(hasAnyData(EMPTY)).toBe(false)
    expect(hasAnyData({ ...EMPTY, recipes: [makeRecipe()] })).toBe(true)
  })
})

describe('describeCloudError', () => {
  it('explica cuando faltan las tablas', () => {
    expect(
      describeCloudError({
        code: '42P01',
        message: 'relation "public.ingredients" does not exist',
      }),
    ).toMatch(/migración SQL/i)
  })

  it('explica cuando RLS bloquea el acceso', () => {
    expect(
      describeCloudError({
        code: '42501',
        message: 'new row violates row-level security policy',
      }),
    ).toMatch(/permiso/i)
  })

  it('explica problemas de conexión', () => {
    expect(describeCloudError(new TypeError('Failed to fetch'))).toMatch(
      /conexión a internet/i,
    )
  })

  it('explica sesión inválida', () => {
    expect(
      describeCloudError({ message: 'JWT expired', code: 'PGRST303' }),
    ).toMatch(/sesión/i)
  })
})

describe('checkEmailAccess', () => {
  function clientWithRpc(rpc: ReturnType<typeof vi.fn>) {
    return { rpc } as unknown as SupabaseClient
  }

  it('devuelve allowed cuando la función de Supabase responde true', async () => {
    const rpc = vi.fn(async () => ({ data: true, error: null }))
    await expect(checkEmailAccess(clientWithRpc(rpc))).resolves.toBe(
      'allowed',
    )
    expect(rpc).toHaveBeenCalledWith('current_email_is_allowed')
  })

  it('devuelve denied cuando el correo ya no está autorizado', async () => {
    const rpc = vi.fn(async () => ({ data: false, error: null }))
    await expect(checkEmailAccess(clientWithRpc(rpc))).resolves.toBe(
      'denied',
    )
  })

  it('devuelve unknown si la función aún no existe o falla', async () => {
    const rpc = vi.fn(async () => ({
      data: null,
      error: { message: 'Could not find the function' },
    }))
    await expect(checkEmailAccess(clientWithRpc(rpc))).resolves.toBe(
      'unknown',
    )
    const throwing = vi.fn(async () => {
      throw new TypeError('Failed to fetch')
    })
    await expect(checkEmailAccess(clientWithRpc(throwing))).resolves.toBe(
      'unknown',
    )
  })
})

describe('errores de autenticación', () => {
  it('valida el formato del correo', () => {
    expect(isValidEmail('tucorreo@ejemplo.com')).toBe(true)
    expect(isValidEmail('  tucorreo@ejemplo.com ')).toBe(true)
    expect(isValidEmail('sin-arroba')).toBe(false)
    expect(isValidEmail('a@b')).toBe(false)
  })

  it('traduce credenciales inválidas y correo sin confirmar', () => {
    expect(
      describeAuthError({ message: 'Invalid login credentials' }),
    ).toBe('Correo o contraseña incorrectos.')
    expect(
      describeAuthError({ message: 'Email not confirmed' }),
    ).toMatch(/confirmar tu correo/i)
  })

  it('explica cuando el correo no está en la lista blanca', () => {
    expect(
      describeAuthError({ message: 'Database error saving new user' }),
    ).toMatch(/no está autorizado para crear una cuenta/i)
    expect(
      describeAuthError({ message: 'Signups not allowed for this instance' }),
    ).toMatch(/registro de nuevas cuentas está desactivado/i)
  })

  it('traduce cuenta existente y contraseña corta', () => {
    expect(
      describeAuthError({ message: 'User already registered' }),
    ).toMatch(/Ya existe una cuenta/i)
    expect(
      describeAuthError({
        message: 'Password should be at least 6 characters.',
      }),
    ).toMatch(/al menos 6 caracteres/i)
  })
})
