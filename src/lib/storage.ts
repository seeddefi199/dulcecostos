import type { AppData } from '../types'
import { normalizeAppData } from './validation'

export const STORAGE_KEY = 'dulcecostos-data-v1'

export function emptyData(): AppData {
  return { ingredients: [], recipes: [], purchases: [], productions: [] }
}

export interface LoadResult {
  data: AppData
  warning: string | null
}

export function loadDataFromKey(storage: Storage, key: string): LoadResult {
  let rawText: string | null
  try {
    rawText = storage.getItem(key)
  } catch {
    return {
      data: emptyData(),
      warning:
        'No se pudo acceder al almacenamiento local del navegador. Los cambios de esta sesión podrían no guardarse.',
    }
  }

  if (!rawText) return { data: emptyData(), warning: null }

  let parsed: unknown
  try {
    parsed = JSON.parse(rawText)
  } catch {
    return {
      data: emptyData(),
      warning:
        'Los datos guardados están dañados y no se pudieron leer. Puedes importar un respaldo o empezar de nuevo.',
    }
  }

  const { data, issues } = normalizeAppData(parsed)
  if (issues.length > 0) {
    return {
      data,
      warning: `Se encontraron datos dañados y se omitieron ${issues.length} elemento(s). Revisa tus ingredientes y recetas.`,
    }
  }
  return { data, warning: null }
}

export function saveDataToKey(
  storage: Storage,
  key: string,
  data: AppData,
): boolean {
  try {
    storage.setItem(key, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}

export function removeKey(storage: Storage, key: string): void {
  try {
    storage.removeItem(key)
  } catch {
    // Si el almacenamiento no está disponible, no hay nada que limpiar.
  }
}

export function loadFromStorage(storage: Storage): LoadResult {
  return loadDataFromKey(storage, STORAGE_KEY)
}

export function saveToStorage(storage: Storage, data: AppData): boolean {
  return saveDataToKey(storage, STORAGE_KEY, data)
}
