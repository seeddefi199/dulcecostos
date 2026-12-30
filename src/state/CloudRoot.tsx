import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session, SupabaseClient } from '@supabase/supabase-js'
import type { AppData } from '../types'
import { App } from '../App'
import { BrandMark } from '../components/BrandMark'
import { AlertIcon } from '../components/icons'
import { LoginPage } from '../pages/LoginPage'
import {
  applyCloudChanges,
  checkEmailAccess,
  fetchCloudData,
  hasAnyData,
  uploadFullData,
} from '../lib/cloud'
import {
  STORAGE_KEY,
  emptyData,
  loadFromStorage,
  removeKey,
} from '../lib/storage'
import { AppStoreProvider, type CloudAdapter } from './AppStore'

function getStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function migrationSkippedKey(userId: string): string {
  return `dulcecostos-migracion-omitida-v1:${userId}`
}

function isMigrationSkipped(storage: Storage, userId: string): boolean {
  try {
    return storage.getItem(migrationSkippedKey(userId)) === '1'
  } catch {
    return false
  }
}

function markMigrationSkipped(storage: Storage, userId: string): void {
  try {
    storage.setItem(migrationSkippedKey(userId), '1')
  } catch {
    // Sin almacenamiento disponible: el aviso volverá a mostrarse.
  }
}

function CloudScreen({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <BrandMark subtitle="Calculadora de costos y rentabilidad para repostería." />
        <div className="card mt-6 p-6 text-center sm:p-7">{children}</div>
      </div>
    </div>
  )
}

function describeCounts(data: AppData): string {
  const parts: string[] = []
  const push = (count: number, singular: string, plural: string) => {
    if (count > 0) parts.push(`${count} ${count === 1 ? singular : plural}`)
  }
  push(data.ingredients.length, 'ingrediente', 'ingredientes')
  push(data.recipes.length, 'receta', 'recetas')
  push(data.purchases.length, 'compra', 'compras')
  push(data.productions.length, 'preparación', 'preparaciones')
  return parts.join(', ')
}

type Phase =
  | { kind: 'loading' }
  | { kind: 'blocked' }
  | { kind: 'load-error'; message: string }
  | { kind: 'migration'; legacy: AppData }
  | { kind: 'ready'; initialData: AppData; warning: string | null }

/**
 * Punto de entrada cuando Supabase está configurado: gestiona la sesión,
 * la carga inicial de datos y la migración de los datos locales.
 */
export function CloudRoot({ client }: { client: SupabaseClient }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined)

  useEffect(() => {
    let active = true
    client.auth
      .getSession()
      .then(({ data }) => {
        if (active) setSession(data.session ?? null)
      })
      .catch(() => {
        if (active) setSession(null)
      })
    const { data } = client.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null)
    })
    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [client])

  if (session === undefined) {
    return (
      <CloudScreen>
        <p role="status" className="text-sm text-muted">
          Comprobando tu sesión…
        </p>
      </CloudScreen>
    )
  }

  if (session === null) {
    return <LoginPage client={client} />
  }

  return (
    <CloudWorkspace
      key={session.user.id}
      client={client}
      userId={session.user.id}
      email={session.user.email ?? ''}
    />
  )
}

interface CloudWorkspaceProps {
  client: SupabaseClient
  userId: string
  email: string
}

function CloudWorkspace({ client, userId, email }: CloudWorkspaceProps) {
  const [attempt, setAttempt] = useState(0)
  const [phase, setPhase] = useState<Phase>({ kind: 'loading' })
  const [migrationError, setMigrationError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)

  const handleSignOut = useCallback(async () => {
    try {
      const { error } = await client.auth.signOut()
      if (error) await client.auth.signOut({ scope: 'local' })
    } catch {
      try {
        await client.auth.signOut({ scope: 'local' })
      } catch {
        // Si tampoco se puede limpiar la sesión local, se recarga la página.
        window.location.reload()
      }
    }
  }, [client])

  const adapter = useMemo<CloudAdapter>(
    () => ({
      userId,
      email,
      applyChanges: (changes) => applyCloudChanges(client, userId, changes),
      signOut: handleSignOut,
    }),
    [client, userId, email, handleSignOut],
  )

  useEffect(() => {
    let cancelled = false

    const run = async () => {
      const access = await checkEmailAccess(client)
      if (cancelled) return
      if (access === 'denied') {
        setPhase({ kind: 'blocked' })
        return
      }

      const result = await fetchCloudData(client, userId)
      if (cancelled) return

      if (result.error) {
        setPhase({ kind: 'load-error', message: result.error })
        return
      }

      const storage = getStorage()
      let legacy: AppData | null = null
      if (
        !result.found &&
        storage &&
        !isMigrationSkipped(storage, userId)
      ) {
        const local = loadFromStorage(storage)
        if (hasAnyData(local.data)) legacy = local.data
      }

      if (legacy) {
        setMigrationError(null)
        setPhase({ kind: 'migration', legacy })
        return
      }

      setPhase({
        kind: 'ready',
        initialData: result.data,
        warning:
          result.issues.length > 0
            ? `Se encontraron datos dañados en la nube y se omitieron ${result.issues.length} elemento(s). Revisa tus ingredientes y recetas.`
            : null,
      })
    }

    void run()
    return () => {
      cancelled = true
    }
  }, [attempt, client, userId])

  const handleUploadLegacy = async () => {
    if (phase.kind !== 'migration' || uploading) return
    setUploading(true)
    setMigrationError(null)
    const legacy = phase.legacy
    const error = await uploadFullData(client, userId, legacy)
    if (error) {
      setMigrationError(error)
      setUploading(false)
      return
    }
    const storage = getStorage()
    if (storage) {
      removeKey(storage, STORAGE_KEY)
      removeKey(storage, migrationSkippedKey(userId))
    }
    setUploading(false)
    setPhase({ kind: 'ready', initialData: legacy, warning: null })
  }

  const handleStartEmpty = () => {
    const storage = getStorage()
    if (storage) markMigrationSkipped(storage, userId)
    setPhase({ kind: 'ready', initialData: emptyData(), warning: null })
  }

  if (phase.kind === 'loading') {
    return (
      <CloudScreen>
        <p role="status" className="text-sm text-muted">
          Cargando tus datos…
        </p>
      </CloudScreen>
    )
  }

  if (phase.kind === 'blocked') {
    return (
      <CloudScreen>
        <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-danger/10 text-danger">
          <AlertIcon className="size-6" />
        </span>
        <h1 className="mt-4 text-xl">Tu correo no está autorizado</h1>
        <p role="alert" className="mt-2 text-sm leading-relaxed text-muted">
          La cuenta {email ? <strong className="font-semibold text-chocolate-800">{email}</strong> : 'actual'} no
          tiene acceso a esta aplicación. Pide al administrador que agregue
          tu correo a la lista de acceso.
        </p>
        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            className="btn btn-primary w-full"
            onClick={() => {
              setPhase({ kind: 'loading' })
              setAttempt((value) => value + 1)
            }}
          >
            Ya me autorizaron, reintentar
          </button>
          <button
            type="button"
            className="btn btn-ghost w-full"
            onClick={() => void handleSignOut()}
          >
            Cerrar sesión
          </button>
        </div>
      </CloudScreen>
    )
  }

  if (phase.kind === 'load-error') {
    return (
      <CloudScreen>
        <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-danger/10 text-danger">
          <AlertIcon className="size-6" />
        </span>
        <h1 className="mt-4 text-xl">No se pudieron cargar tus datos</h1>
        <p role="alert" className="mt-2 text-sm leading-relaxed text-muted">
          {phase.message}
        </p>
        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            className="btn btn-primary w-full"
            onClick={() => {
              setPhase({ kind: 'loading' })
              setAttempt((value) => value + 1)
            }}
          >
            Reintentar
          </button>
          <button
            type="button"
            className="btn btn-ghost w-full"
            onClick={() => void handleSignOut()}
          >
            Cerrar sesión
          </button>
        </div>
      </CloudScreen>
    )
  }

  if (phase.kind === 'migration') {
    const counts = describeCounts(phase.legacy)
    return (
      <CloudScreen>
        <h1 className="text-xl">Tienes datos guardados en este dispositivo</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Encontramos <strong className="font-semibold text-chocolate-800">{counts}</strong>{' '}
          guardados antes en este navegador. ¿Quieres subirlos a tu cuenta
          para verlos en todos tus dispositivos?
        </p>
        {migrationError && (
          <p
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-2xl bg-danger/10 px-4 py-3 text-left text-sm text-danger"
          >
            <AlertIcon className="mt-0.5 size-4 shrink-0" />
            <span>{migrationError}</span>
          </p>
        )}
        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            className="btn btn-primary w-full"
            onClick={() => void handleUploadLegacy()}
            disabled={uploading}
          >
            {uploading ? 'Subiendo datos…' : 'Subir estos datos a mi cuenta'}
          </button>
          <button
            type="button"
            className="btn btn-secondary w-full"
            onClick={handleStartEmpty}
            disabled={uploading}
          >
            Empezar con mi cuenta vacía
          </button>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-muted">
          Si empiezas vacío, tus datos locales no se borran: podrás subirlos
          más tarde desde la sección Respaldo.
        </p>
      </CloudScreen>
    )
  }

  return (
    <AppStoreProvider
      cloud={adapter}
      initialData={phase.initialData}
      initialWarning={phase.warning}
    >
      <App />
    </AppStoreProvider>
  )
}
