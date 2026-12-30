import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { SupabaseClient } from '@supabase/supabase-js'
import { describe, expect, it, vi } from 'vitest'
import { LoginPage } from './LoginPage'

interface AuthMocks {
  signInWithPassword: ReturnType<typeof vi.fn>
  signUp: ReturnType<typeof vi.fn>
}

function makeClient(overrides: Partial<AuthMocks> = {}) {
  const auth: AuthMocks = {
    signInWithPassword:
      overrides.signInWithPassword ??
      vi.fn(async () => ({ data: { session: null }, error: null })),
    signUp:
      overrides.signUp ??
      vi.fn(async () => ({ data: { session: null }, error: null })),
  }
  const client = { auth } as unknown as SupabaseClient
  return { client, auth }
}

describe('LoginPage', () => {
  it('valida el correo antes de llamar a Supabase', async () => {
    const user = userEvent.setup()
    const { client, auth } = makeClient()
    render(<LoginPage client={client} />)

    await user.type(screen.getByLabelText('Correo electrónico'), 'sin-arroba')
    await user.type(screen.getByLabelText('Contraseña'), 'secreta123')
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    expect(
      await screen.findByText(/correo electrónico válido/i),
    ).toBeInTheDocument()
    expect(auth.signInWithPassword).not.toHaveBeenCalled()
  })

  it('muestra el error cuando las credenciales son incorrectas', async () => {
    const user = userEvent.setup()
    const { client } = makeClient({
      signInWithPassword: vi.fn(async () => ({
        data: { session: null },
        error: { message: 'Invalid login credentials' },
      })),
    })
    render(<LoginPage client={client} />)

    await user.type(
      screen.getByLabelText('Correo electrónico'),
      'duena@ejemplo.com',
    )
    await user.type(screen.getByLabelText('Contraseña'), 'incorrecta')
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    expect(
      await screen.findByText('Correo o contraseña incorrectos.'),
    ).toBeInTheDocument()
  })

  it('pide confirmar el correo tras crear una cuenta', async () => {
    const user = userEvent.setup()
    const signUp = vi.fn(async () => ({
      data: { session: null, user: { id: 'u1' } },
      error: null,
    }))
    const { client } = makeClient({ signUp })
    render(<LoginPage client={client} />)

    await user.click(screen.getByRole('button', { name: 'Crea tu cuenta' }))

    const passwordInput = screen.getByLabelText('Contraseña')
    await user.type(
      screen.getByLabelText('Correo electrónico'),
      'duena@ejemplo.com',
    )
    await user.type(passwordInput, 'abc')
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'La contraseña debe tener al menos 6 caracteres.',
    )
    expect(signUp).not.toHaveBeenCalled()

    await user.clear(passwordInput)
    await user.type(passwordInput, 'secreta123')
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    expect(await screen.findByText(/Te enviamos un correo/i)).toBeInTheDocument()
    expect(signUp).toHaveBeenCalledWith({
      email: 'duena@ejemplo.com',
      password: 'secreta123',
      options: {
        emailRedirectTo: window.location.origin + window.location.pathname,
      },
    })
    expect(
      screen.getByRole('heading', { name: 'Inicia sesión' }),
    ).toBeInTheDocument()
  })

  it('explica cuando el correo no está autorizado para registrarse', async () => {
    const user = userEvent.setup()
    const { client, auth } = makeClient({
      signUp: vi.fn(async () => ({
        data: { session: null, user: null },
        error: { message: 'Database error saving new user' },
      })),
    })
    render(<LoginPage client={client} />)

    await user.click(screen.getByRole('button', { name: 'Crea tu cuenta' }))
    expect(screen.getByText(/Solo pueden crear cuenta los correos autorizados/i)).toBeInTheDocument()
    await user.type(
      screen.getByLabelText('Correo electrónico'),
      'intruso@ejemplo.com',
    )
    await user.type(screen.getByLabelText('Contraseña'), 'secreta123')
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /no está autorizado para crear una cuenta/i,
    )
    expect(auth.signUp).toHaveBeenCalledTimes(1)
  })

  it('muestra el error si Supabase rechaza el registro', async () => {
    const user = userEvent.setup()
    const { client } = makeClient({
      signUp: vi.fn(async () => ({
        data: { session: null },
        error: { message: 'User already registered' },
      })),
    })
    render(<LoginPage client={client} />)

    await user.click(screen.getByRole('button', { name: 'Crea tu cuenta' }))
    await user.type(
      screen.getByLabelText('Correo electrónico'),
      'duena@ejemplo.com',
    )
    await user.type(screen.getByLabelText('Contraseña'), 'secreta123')
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    expect(
      await screen.findByText(/Ya existe una cuenta con este correo/i),
    ).toBeInTheDocument()
  })
})
