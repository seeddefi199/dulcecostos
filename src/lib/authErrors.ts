import { isRecord } from './validation'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim())
}

/**
 * Traduce los errores de autenticación de Supabase a mensajes claros.
 */
export function describeAuthError(error: unknown): string {
  const message =
    typeof error === 'string'
      ? error
      : isRecord(error) && typeof error.message === 'string'
        ? error.message
        : ''
  const lower = message.toLowerCase()

  if (!message) {
    return 'No se pudo completar la operación. Inténtalo de nuevo.'
  }
  if (lower.includes('invalid login credentials')) {
    return 'Correo o contraseña incorrectos.'
  }
  if (lower.includes('email not confirmed')) {
    return 'Debes confirmar tu correo antes de iniciar sesión. Revisa tu bandeja de entrada.'
  }
  if (lower.includes('user already registered') || lower.includes('already been registered')) {
    return 'Ya existe una cuenta con este correo. Inicia sesión.'
  }
  if (lower.includes('password should be at least')) {
    return 'La contraseña debe tener al menos 6 caracteres.'
  }
  if (lower.includes('unable to validate email') || lower.includes('invalid format')) {
    return 'El correo electrónico no es válido.'
  }
  if (
    lower.includes('database error saving new user') ||
    lower.includes('no autorizado')
  ) {
    return 'Este correo no está autorizado para crear una cuenta. Pide al administrador que lo agregue a la lista de acceso.'
  }
  if (
    lower.includes('signups not allowed') ||
    lower.includes('signup is disabled') ||
    lower.includes('signups are disabled')
  ) {
    return 'El registro de nuevas cuentas está desactivado. Pide al administrador que cree tu cuenta.'
  }
  if (
    lower.includes('rate limit') ||
    lower.includes('too many requests') ||
    lower.includes('over_email_send')
  ) {
    return 'Se alcanzó el límite de intentos o de correos. Espera unos minutos e inténtalo de nuevo.'
  }
  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return 'No se pudo conectar con el servidor. Revisa tu conexión a internet.'
  }
  if (lower.includes('invalid api key') || lower.includes('no api key')) {
    return 'La configuración de Supabase no es válida. Revisa las variables de entorno.'
  }
  return `No se pudo completar la operación: ${message}`
}
