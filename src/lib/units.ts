import type { Dimension, PurchaseUnit } from '../types'

export const UNITS: PurchaseUnit[] = ['kg', 'g', 'l', 'ml', 'unit']

export const UNIT_LABELS: Record<PurchaseUnit, string> = {
  kg: 'kg',
  g: 'g',
  l: 'L',
  ml: 'ml',
  unit: 'u',
}

export const UNIT_NAMES: Record<PurchaseUnit, string> = {
  kg: 'kilogramos (kg)',
  g: 'gramos (g)',
  l: 'litros (L)',
  ml: 'mililitros (ml)',
  unit: 'unidades (u)',
}

const DIMENSION_BY_UNIT: Record<PurchaseUnit, Dimension> = {
  kg: 'mass',
  g: 'mass',
  l: 'volume',
  ml: 'volume',
  unit: 'count',
}

export function isPurchaseUnit(value: unknown): value is PurchaseUnit {
  return (
    value === 'kg' ||
    value === 'g' ||
    value === 'l' ||
    value === 'ml' ||
    value === 'unit'
  )
}

export function unitDimension(unit: PurchaseUnit): Dimension {
  return DIMENSION_BY_UNIT[unit]
}

export function unitsForDimension(dimension: Dimension): PurchaseUnit[] {
  return UNITS.filter((unit) => DIMENSION_BY_UNIT[unit] === dimension)
}

export function areUnitsCompatible(a: PurchaseUnit, b: PurchaseUnit): boolean {
  return DIMENSION_BY_UNIT[a] === DIMENSION_BY_UNIT[b]
}

/** Converts a quantity to the base unit: g (mass), ml (volume) or u (count). */
export function toBaseUnit(quantity: number, unit: PurchaseUnit): number {
  switch (unit) {
    case 'kg':
      return quantity * 1000
    case 'l':
      return quantity * 1000
    case 'g':
    case 'ml':
    case 'unit':
      return quantity
  }
}
