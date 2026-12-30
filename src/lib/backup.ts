import type {
  AppData,
  Backup,
  Ingredient,
  ProductionRecord,
  Purchase,
  Recipe,
} from '../types'
import {
  isRecord,
  normalizeIngredient,
  normalizeProductionRecord,
  normalizePurchase,
  normalizeRecipe,
} from './validation'

export function createBackup(data: AppData, now: Date = new Date()): Backup {
  return {
    app: 'DulceCostos',
    schemaVersion: 1,
    exportedAt: now.toISOString(),
    ingredients: data.ingredients,
    recipes: data.recipes,
    purchases: data.purchases,
    productions: data.productions,
  }
}

export type BackupValidationResult =
  | { ok: true; data: AppData }
  | { ok: false; error: string }

/**
 * Valida la estructura completa de un respaldo antes de reemplazar datos.
 * Es estricto: cualquier elemento inválido invalida el respaldo completo.
 * `purchases` y `productions` son opcionales para aceptar respaldos
 * anteriores que no incluían compras ni preparaciones.
 */
export function validateBackupObject(raw: unknown): BackupValidationResult {
  if (!isRecord(raw)) {
    return { ok: false, error: 'El respaldo no tiene una estructura válida.' }
  }
  if (raw.app !== 'DulceCostos') {
    return {
      ok: false,
      error: 'El archivo no corresponde a un respaldo de DulceCostos.',
    }
  }
  if (raw.schemaVersion !== 1) {
    return {
      ok: false,
      error: 'La versión del respaldo no es compatible (se esperaba la versión 1).',
    }
  }
  if (!Array.isArray(raw.ingredients) || !Array.isArray(raw.recipes)) {
    return {
      ok: false,
      error: 'El respaldo debe incluir las listas de ingredientes y recetas.',
    }
  }

  const ingredients: Ingredient[] = []
  for (const item of raw.ingredients) {
    const normalized = normalizeIngredient(item)
    if (!normalized) {
      return {
        ok: false,
        error: 'El respaldo contiene un ingrediente con datos inválidos.',
      }
    }
    ingredients.push(normalized)
  }

  const recipes: Recipe[] = []
  for (const item of raw.recipes) {
    const normalized = normalizeRecipe(item)
    if (!normalized) {
      return {
        ok: false,
        error: 'El respaldo contiene una receta con datos inválidos.',
      }
    }
    recipes.push(normalized)
  }

  const purchases: Purchase[] = []
  if (raw.purchases !== undefined) {
    if (!Array.isArray(raw.purchases)) {
      return {
        ok: false,
        error: 'La lista de compras del respaldo no es válida.',
      }
    }
    for (const item of raw.purchases) {
      const normalized = normalizePurchase(item)
      if (!normalized) {
        return {
          ok: false,
          error: 'El respaldo contiene una compra con datos inválidos.',
        }
      }
      purchases.push(normalized)
    }
  }

  const productions: ProductionRecord[] = []
  if (raw.productions !== undefined) {
    if (!Array.isArray(raw.productions)) {
      return {
        ok: false,
        error: 'La lista de preparaciones del respaldo no es válida.',
      }
    }
    for (const item of raw.productions) {
      const normalized = normalizeProductionRecord(item)
      if (!normalized) {
        return {
          ok: false,
          error: 'El respaldo contiene una preparación con datos inválidos.',
        }
      }
      productions.push(normalized)
    }
  }

  return { ok: true, data: { ingredients, recipes, purchases, productions } }
}

export function parseBackupText(text: string): BackupValidationResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return {
      ok: false,
      error: 'El archivo no contiene un JSON válido.',
    }
  }
  return validateBackupObject(parsed)
}
