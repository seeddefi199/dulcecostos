import { useState, type FormEvent } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { BrandMark } from '../components/BrandMark'
import { AlertIcon, CheckIcon } from '../components/icons'
import { describeAuthError, isValidEmail } from '../lib/authErrors'

type Mode = 'signin' | 'signup'

export function LoginPage({ client }: { client: SupabaseClient }) {
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const switchMode = (next: Mode) => {
    setMode(next)
    setError(null)
    setInfo(null)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setInfo(null)

    const trimmedEmail = email.trim()
    if (!isValidEmail(trimmedEmail)) {
      setError('Escribe un correo electrónico válido.')
      return
    }
    if (mode === 'signup' && password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.')
      return
    }
    if (!password) {
      setError('Escribe tu contraseña.')
      return
    }

    setSubmitting(true)
    try {
      if (mode === 'signin') {
        const { error: authError } = await client.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        })
        if (authError) {
          setError(describeAuthError(authError))
          setSubmitting(false)
        }
        // Si todo sale bien, onAuthStateChange en CloudRoot abre la app.
        return
      }

      const { data, error: authError } = await client.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          emailRedirectTo:
            window.location.origin + window.location.pathname,
        },
      })
      if (authError) {
        setError(describeAuthError(authError))
        setSubmitting(false)
        return
      }
      if (!data.session) {
        setInfo(
          `Te enviamos un correo de confirmación a «${trimmedEmail}». Ábrelo (revisa también spam) y luego inicia sesión aquí.`,
        )
        setMode('signin')
        setPassword('')
        setSubmitting(false)
      }
    } catch (caught) {
      setError(describeAuthError(caught))
      setSubmitting(false)
    }
  }

  const isSignup = mode === 'signup'

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <BrandMark subtitle="Calculadora de costos y rentabilidad para repostería." />

        <div className="card mt-6 p-6 sm:p-7">
          <h1 className="text-2xl">
            {isSignup ? 'Crea tu cuenta' : 'Inicia sesión'}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">
            {isSignup
              ? 'Tus ingredientes, recetas, compras y preparaciones se guardarán en tu cuenta y estarán disponibles en todos tus dispositivos. Solo pueden crear cuenta los correos autorizados.'
              : 'Entra para ver tus ingredientes, recetas, compras y preparaciones guardadas en la nube.'}
          </p>

          <form className="mt-5 space-y-4" onSubmit={handleSubmit} noValidate>
            <div>
              <label htmlFor="login-email" className="field-label">
                Correo electrónico
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                className="field-input"
                placeholder="tucorreo@ejemplo.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                disabled={submitting}
              />
            </div>

            <div>
              <label htmlFor="login-password" className="field-label">
                Contraseña
              </label>
              <input
                id="login-password"
                type="password"
                autoComplete={isSignup ? 'new-password' : 'current-password'}
                className="field-input"
                placeholder={
                  isSignup ? 'Mínimo 6 caracteres' : 'Tu contraseña'
                }
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={submitting}
              />
              {isSignup && (
                <p className="field-help">Usa al menos 6 caracteres.</p>
              )}
            </div>

            {error && (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger"
              >
                <AlertIcon className="mt-0.5 size-4 shrink-0" />
                <span>{error}</span>
              </p>
            )}

            {info && (
              <p
                role="status"
                className="flex items-start gap-2 rounded-2xl bg-success/10 px-4 py-3 text-sm text-success"
              >
                <CheckIcon className="mt-0.5 size-4 shrink-0" />
                <span>{info}</span>
              </p>
            )}

            <button
              type="submit"
              className="btn btn-primary w-full"
              disabled={submitting}
            >
              {submitting
                ? 'Procesando…'
                : isSignup
                  ? 'Crear cuenta'
                  : 'Iniciar sesión'}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-muted">
            {isSignup
              ? '¿Ya tienes cuenta?'
              : '¿Todavía no tienes cuenta?'}{' '}
            <button
              type="button"
              className="cursor-pointer font-semibold text-caramel-500 underline-offset-2 hover:text-caramel-600 hover:underline"
              onClick={() => switchMode(isSignup ? 'signin' : 'signup')}
              disabled={submitting}
            >
              {isSignup ? 'Inicia sesión' : 'Crea tu cuenta'}
            </button>
          </p>
        </div>

        <p className="mt-5 text-center text-xs leading-relaxed text-muted">
          Tus datos se guardan en Supabase y solo tu cuenta puede verlos. El
          acceso está limitado a correos autorizados.
        </p>
      </div>
    </div>
  )
}
