import type { SupabaseClient } from '@supabase/supabase-js'
import type {
  AppData,
  Ingredient,
  ProductionRecord,
  Purchase,
  Recipe,
} from '../types'
import { emptyData } from './storage'
import {
  isRecord,
  normalizeIngredient,
  normalizeProductionRecord,
  normalizePurchase,
  normalizeRecipe,
} from './validation'

export const CLOUD_COLLECTIONS = [
  'ingredients',
  'recipes',
  'purchases',
  'productions',
] as const

export type CloudCollection = (typeof CLOUD_COLLECTIONS)[number]

export type CloudEntity = Ingredient | Recipe | Purchase | ProductionRecord

const LABELS: Record<
  CloudCollection,
  { singular: string; plural: string }
> = {
  ingredients: { singular: 'Ingrediente', plural: 'ingredientes' },
  recipes: { singular: 'Receta', plural: 'recetas' },
  purchases: { singular: 'Compra', plural: 'compras' },
  productions: { singular: 'Preparación', plural: 'preparaciones' },
}

function normalizeEntity(
  collection: CloudCollection,
  raw: unknown,
): CloudEntity | null {
  switch (collection) {
    case 'ingredients':
      return normalizeIngredient(raw)
    case 'recipes':
      return normalizeRecipe(raw)
    case 'purchases':
      return normalizePurchase(raw)
    case 'productions':
      return normalizeProductionRecord(raw)
  }
}

export interface CloudRow {
  id: string
  sort_order: number
  data: unknown
}

/**
 * Convierte las filas recibidas de Supabase en elementos válidos, en el
 * orden guardado. Los registros dañados se omiten y se informan.
 */
export function parseCloudRows(
  collection: CloudCollection,
  rows: unknown[],
): { items: CloudEntity[]; issues: string[] } {
  const issues: string[] = []
  const validRows: CloudRow[] = []

  rows.forEach((raw, index) => {
    if (
      !isRecord(raw) ||
      typeof raw.id !== 'string' ||
      !Number.isFinite(raw.sort_order) ||
      !('data' in raw)
    ) {
      issues.push(
        `Registro #${index + 1} de ${LABELS[collection].plural} omitido por estar dañado.`,
      )
      return
    }
    validRows.push({
      id: raw.id,
      sort_order: raw.sort_order as number,
      data: raw.data,
    })
  })

  validRows.sort((a, b) => a.sort_order - b.sort_order)

  const items: CloudEntity[] = []
  for (const row of validRows) {
    const normalized = normalizeEntity(collection, row.data)
    if (!normalized || normalized.id !== row.id) {
      issues.push(
        `${LABELS[collection].singular} «${row.id}» omitido por estar dañado.`,
      )
      continue
    }
    items.push(normalized)
  }

  return { items, issues }
}

export interface CollectionChange {
  collection: CloudCollection
  upserts: { id: string; sortOrder: number; data: CloudEntity }[]
  deletes: string[]
}

/**
 * Calcula los cambios mínimos entre dos estados completos: altas, ediciones,
 * cambios de posición y bajas por colección.
 */
export function diffData(prev: AppData, next: AppData): CollectionChange[] {
  const changes: CollectionChange[] = []

  for (const collection of CLOUD_COLLECTIONS) {
    const prevItems = prev[collection] as CloudEntity[]
    const nextItems = next[collection] as CloudEntity[]

    const prevIndex = new Map<string, number>()
    const prevJson = new Map<string, string>()
    prevItems.forEach((item, index) => {
      prevIndex.set(item.id, index)
      prevJson.set(item.id, JSON.stringify(item))
    })

    const nextIds = new Set<string>()
    const upserts: CollectionChange['upserts'] = []

    nextItems.forEach((item, index) => {
      nextIds.add(item.id)
      const serialized = JSON.stringify(item)
      const dataChanged = prevJson.get(item.id) !== serialized
      const positionChanged = prevIndex.get(item.id) !== index
      if (dataChanged || positionChanged) {
        upserts.push({ id: item.id, sortOrder: index, data: item })
      }
    })

    const deletes = prevItems
      .filter((item) => !nextIds.has(item.id))
      .map((item) => item.id)

    if (upserts.length > 0 || deletes.length > 0) {
      changes.push({ collection, upserts, deletes })
    }
  }

  return changes
}

export function hasAnyData(data: AppData): boolean {
  return (
    data.ingredients.length > 0 ||
    data.recipes.length > 0 ||
    data.purchases.length > 0 ||
    data.productions.length > 0
  )
}

/**
 * Traduce los errores de Supabase/red a mensajes comprensibles en español.
 */
export function describeCloudError(error: unknown): string {
  const raw =
    typeof error === 'string'
      ? error
      : isRecord(error) && typeof error.message === 'string'
        ? error.message
        : ''
  const code =
    isRecord(error) && typeof error.code === 'string' ? error.code : ''
  const lower = raw.toLowerCase()

  if (!raw) {
    return 'No se pudo conectar con la nube. Inténtalo de nuevo.'
  }
  if (
    code === '42P01' ||
    code === 'PGRST205' ||
    lower.includes('could not find the table') ||
    lower.includes('does not exist') ||
    lower.includes('schema cache')
  ) {
    return 'Las tablas de la base de datos aún no están creadas. Ejecuta la migración SQL en Supabase.'
  }
  if (
    code === '42501' ||
    lower.includes('row-level security') ||
    lower.includes('permission denied')
  ) {
    return 'Tu cuenta no tiene permiso para acceder a estos datos. Si tu correo fue retirado de la lista de acceso, pide al administrador que lo autorice de nuevo.'
  }
  if (
    code === 'PGRST301' ||
    code === 'PGRST303' ||
    lower.includes('jwt') ||
    lower.includes('invalid api key')
  ) {
    return 'Tu sesión no es válida o expiró. Cierra sesión y vuelve a entrar.'
  }
  if (lower.includes('no api key')) {
    return 'La configuración de Supabase no es válida. Revisa las variables de entorno.'
  }
  if (
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('load failed') ||
    lower.includes('network request failed') ||
    lower.includes('fetch failed')
  ) {
    return 'No se pudo conectar con la nube. Revisa tu conexión a internet.'
  }
  return `Error de sincronización: ${raw}`
}

export type EmailAccess = 'allowed' | 'denied' | 'unknown'

/**
 * Consulta si el correo de la sesión actual sigue en la lista blanca.
 * Devuelve 'unknown' si la migración de lista blanca aún no está aplicada
 * en Supabase, para no bloquear la app mientras tanto.
 */
export async function checkEmailAccess(
  client: SupabaseClient,
): Promise<EmailAccess> {
  try {
    const { data, error } = await client.rpc('current_email_is_allowed')
    if (error) return 'unknown'
    return data === true ? 'allowed' : 'denied'
  } catch {
    return 'unknown'
  }
}

export interface CloudLoadResult {
  data: AppData
  /** true si el usuario ya tiene al menos un registro guardado en la nube. */
  found: boolean
  issues: string[]
  error: string | null
}

export async function fetchCloudData(
  client: SupabaseClient,
  userId: string,
): Promise<CloudLoadResult> {
  try {
    const responses = await Promise.all(
      CLOUD_COLLECTIONS.map(async (collection) => {
        const response = await client
          .from(collection)
          .select('id, sort_order, data')
          .eq('user_id', userId)
          .order('sort_order', { ascending: true })
        return { collection, response }
      }),
    )

    const parsed = new Map<CloudCollection, CloudEntity[]>()
    const issues: string[] = []
    let found = false

    for (const { collection, response } of responses) {
      if (response.error) {
        return {
          data: emptyData(),
          found: false,
          issues: [],
          error: describeCloudError(response.error),
        }
      }
      const rows = Array.isArray(response.data)
        ? (response.data as unknown[])
        : []
      if (rows.length > 0) found = true
      const result = parseCloudRows(collection, rows)
      parsed.set(collection, result.items)
      issues.push(...result.issues)
    }

    return {
      data: {
        ingredients: (parsed.get('ingredients') ?? []) as Ingredient[],
        recipes: (parsed.get('recipes') ?? []) as Recipe[],
        purchases: (parsed.get('purchases') ?? []) as Purchase[],
        productions: (parsed.get('productions') ??
          []) as ProductionRecord[],
      },
      found,
      issues,
      error: null,
    }
  } catch (error) {
    return {
      data: emptyData(),
      found: false,
      issues: [],
      error: describeCloudError(error),
    }
  }
}

/**
 * Aplica los cambios a Supabase. Devuelve null si todo salió bien o un
 * mensaje de error comprensible si algo falló.
 */
export async function applyCloudChanges(
  client: SupabaseClient,
  userId: string,
  changes: CollectionChange[],
): Promise<string | null> {
  try {
    for (const change of changes) {
      if (change.deletes.length > 0) {
        const { error } = await client
          .from(change.collection)
          .delete()
          .eq('user_id', userId)
          .in('id', change.deletes)
        if (error) return describeCloudError(error)
      }

      if (change.upserts.length > 0) {
        const now = new Date().toISOString()
        const rows = change.upserts.map((item) => ({
          user_id: userId,
          id: item.id,
          sort_order: item.sortOrder,
          data: item.data,
          updated_at: now,
        }))
        const { error } = await client
          .from(change.collection)
          .upsert(rows, { onConflict: 'user_id,id' })
        if (error) return describeCloudError(error)
      }
    }
  } catch (error) {
    return describeCloudError(error)
  }
  return null
}

/**
 * Sube un estado completo como si la nube estuviera vacía. Se usa al
 * migrar los datos locales del navegador a la cuenta recién creada.
 */
export async function uploadFullData(
  client: SupabaseClient,
  userId: string,
  data: AppData,
): Promise<string | null> {
  return applyCloudChanges(client, userId, diffData(emptyData(), data))
}
