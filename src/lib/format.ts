const grouping = /\B(?=(\d{3})+(?!\d))/g

/**
 * Formatea un número con separador de miles "." y decimales ",".
 * Redondea solo para mostrar; nunca usar el resultado para seguir calculando.
 */
export function formatDecimal(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '—'
  const negative = value < 0
  const factor = 10 ** decimals
  const rounded =
    Math.round((Math.abs(value) + Number.EPSILON) * factor) / factor
  const [integerPart, decimalPart] = rounded.toFixed(decimals).split('.')
  const grouped = integerPart.replace(grouping, '.')
  const sign = negative && rounded !== 0 ? '-' : ''
  return decimals > 0 ? `${sign}${grouped},${decimalPart}` : `${sign}${grouped}`
}

export function formatBs(value: number): string {
  if (!Number.isFinite(value)) return '—'
  return `Bs ${formatDecimal(value, 2)}`
}

export function formatPercent(value: number): string {
  if (!Number.isFinite(value)) return '—'
  return `${formatDecimal(value, 2)}%`
}

/** Convierte texto de un campo numérico a número; vacío o inválido => null. */
export function parseNumberInput(value: string): number | null {
  const normalized = value.trim().replace(',', '.')
  if (normalized === '') return null
  const parsed = Number(normalized)
  return Number.isFinite(parsed) ? parsed : null
}

/** Convierte un número a texto editable sin redondear. */
export function toInputValue(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return ''
  return String(value)
}

function padTwo(value: number): string {
  return String(value).padStart(2, '0')
}

/** Fecha local en formato YYYY-MM-DD para inputs type="date". */
export function toDateInputValue(date: Date): string {
  return `${date.getFullYear()}-${padTwo(date.getMonth() + 1)}-${padTwo(date.getDate())}`
}

export function todayDateInputValue(): string {
  return toDateInputValue(new Date())
}

/** Muestra una fecha YYYY-MM-DD como DD/MM/YYYY sin desfase de zona horaria. */
export function formatDisplayDate(date: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(date)
  if (match) return `${match[3]}/${match[2]}/${match[1]}`
  const parsed = new Date(date)
  if (Number.isNaN(parsed.getTime())) return date
  return `${padTwo(parsed.getDate())}/${padTwo(parsed.getMonth() + 1)}/${parsed.getFullYear()}`
}

export function formatDateTimeDisplay(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return `${formatDisplayDate(toDateInputValue(date))} ${padTwo(date.getHours())}:${padTwo(date.getMinutes())}`
}
