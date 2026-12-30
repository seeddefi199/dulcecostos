import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import type { AppData } from '../types'
import { useAppStore } from '../state/AppStore'
import { createBackup, parseBackupText } from '../lib/backup'
import { hasAnyData } from '../lib/cloud'
import { STORAGE_KEY, loadFromStorage, removeKey } from '../lib/storage'
import { ConfirmDialog } from '../components/ConfirmDialog'
import {
  AlertIcon,
  BackupIcon,
  CheckIcon,
} from '../components/icons'

interface PendingImport {
  data: AppData
  fileName: string
}

function getStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function describeData(data: AppData): string {
  const count = (
    value: number,
    singular: string,
    plural: string,
  ): string => `${value} ${value === 1 ? singular : plural}`
  return `${count(data.ingredients.length, 'ingrediente', 'ingredientes')}, ${count(
    data.recipes.length,
    'receta',
    'recetas',
  )}, ${count(data.purchases.length, 'compra', 'compras')} y ${count(
    data.productions.length,
    'preparación',
    'preparaciones',
  )}`
}

export function BackupPage() {
  const {
    ingredients,
    recipes,
    purchases,
    productions,
    replaceData,
    account,
    cloudStatus,
    cloudError,
    syncRevision,
  } = useAppStore()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [pendingImport, setPendingImport] = useState<PendingImport | null>(
    null,
  )
  const [importError, setImportError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [exportMessage, setExportMessage] = useState<string | null>(null)
  const [signingOut, setSigningOut] = useState(false)
  const [legacyLocal, setLegacyLocal] = useState<AppData | null>(() => {
    if (!account) return null
    const storage = getStorage()
    if (!storage) return null
    const result = loadFromStorage(storage)
    return hasAnyData(result.data) ? result.data : null
  })
  const [confirmLegacyUpload, setConfirmLegacyUpload] = useState(false)
  const [legacyMessage, setLegacyMessage] = useState<string | null>(null)
  const [legacyUploading, setLegacyUploading] = useState(false)
  const legacyBaseRevisionRef = useRef(0)

  // Cuando la sincronización de los datos locales termina bien, recién
  // entonces se elimina la copia local para no perderla si algo falla.
  useEffect(() => {
    if (!legacyUploading) return
    if (
      syncRevision > legacyBaseRevisionRef.current &&
      cloudStatus === 'synced' &&
      !cloudError
    ) {
      const storage = getStorage()
      if (storage) removeKey(storage, STORAGE_KEY)
      setLegacyLocal(null)
      setLegacyMessage('Los datos locales se copiaron a tu cuenta.')
      setLegacyUploading(false)
    }
  }, [legacyUploading, syncRevision, cloudStatus, cloudError])

  const handleSignOut = async () => {
    if (!account || signingOut) return
    setSigningOut(true)
    try {
      await account.signOut()
    } finally {
      setSigningOut(false)
    }
  }

  const handleExport = () => {
    setExportMessage(null)
    const backup = createBackup({ ingredients, recipes, purchases, productions })
    const date = new Date().toISOString().slice(0, 10)
    const fileName = `dulcecostos-respaldo-${date}.json`

    if (typeof URL.createObjectURL !== 'function') {
      setImportError(
        'Este navegador no permite descargar archivos directamente. Prueba desde otro navegador.',
      )
      return
    }

    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = fileName
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
    setExportMessage(`Respaldo exportado como «${fileName}».`)
  }

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) return

    setSuccessMessage(null)
    setExportMessage(null)
    setImportError(null)

    try {
      const text = await file.text()
      const result = parseBackupText(text)
      if (!result.ok) {
        setPendingImport(null)
        setImportError(result.error)
      } else {
        setPendingImport({ data: result.data, fileName: file.name })
      }
    } catch {
      setPendingImport(null)
      setImportError('No se pudo leer el archivo seleccionado.')
    } finally {
      input.value = ''
    }
  }

  const handleConfirmImport = () => {
    if (!pendingImport) return
    const countIngredients = pendingImport.data.ingredients.length
    const countRecipes = pendingImport.data.recipes.length
    const countPurchases = pendingImport.data.purchases.length
    const countProductions = pendingImport.data.productions.length
    replaceData(pendingImport.data)
    const baseMessage = `Respaldo importado: ${countIngredients} ${
      countIngredients === 1 ? 'ingrediente' : 'ingredientes'
    } y ${countRecipes} ${countRecipes === 1 ? 'receta' : 'recetas'}.`
    setSuccessMessage(
      countPurchases > 0 || countProductions > 0
        ? `${baseMessage} También se importaron ${countPurchases} ${
            countPurchases === 1 ? 'compra' : 'compras'
          } y ${countProductions} ${
            countProductions === 1 ? 'preparación' : 'preparaciones'
          }.`
        : baseMessage,
    )
    setPendingImport(null)
  }

  const handleConfirmLegacyUpload = () => {
    if (!legacyLocal || legacyUploading) return
    legacyBaseRevisionRef.current = syncRevision
    setLegacyUploading(true)
    setConfirmLegacyUpload(false)
    replaceData(legacyLocal)
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Tus datos</p>
        <h1 className="mt-1 text-3xl sm:text-4xl">Respaldo de datos</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          {account
            ? 'Tus datos se guardan en tu cuenta. También puedes exportarlos a un archivo JSON o restaurarlos desde un respaldo anterior.'
            : 'Exporta toda tu información a un archivo JSON o restáurala desde un respaldo anterior.'}
        </p>
      </div>

      {account && (
        <section
          className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
          aria-labelledby="cuenta-title"
        >
          <div className="flex min-w-0 items-center gap-4">
            <span
              aria-hidden="true"
              className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-chocolate-900 font-display text-xl font-bold text-peach-50"
            >
              {(account.email.trim()[0] ?? 'U').toUpperCase()}
            </span>
            <div className="min-w-0">
              <p id="cuenta-title" className="font-display text-lg font-bold text-chocolate-900">
                Tu cuenta
              </p>
              <p className="truncate text-sm text-muted">{account.email}</p>
              <p className="mt-1 text-xs text-muted">
                {cloudStatus === 'syncing'
                  ? 'Sincronizando cambios…'
                  : cloudStatus === 'error'
                    ? 'Hay cambios pendientes de sincronizar.'
                    : 'Datos sincronizados con la nube.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-secondary shrink-0 self-start sm:self-auto"
            onClick={() => void handleSignOut()}
            disabled={signingOut}
          >
            {signingOut ? 'Cerrando sesión…' : 'Cerrar sesión'}
          </button>
        </section>
      )}

      <div className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-center gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-peach-50 text-caramel-500">
            <BackupIcon className="size-6" />
          </span>
          <div>
            <p className="font-display text-lg font-bold text-chocolate-900">
              {account ? 'En tu cuenta tienes' : 'En este dispositivo tienes'}
            </p>
            <p className="text-sm text-muted">
              {ingredients.length}{' '}
              {ingredients.length === 1 ? 'ingrediente' : 'ingredientes'},{' '}
              {recipes.length} {recipes.length === 1 ? 'receta' : 'recetas'},{' '}
              {purchases.length}{' '}
              {purchases.length === 1 ? 'compra' : 'compras'} y{' '}
              {productions.length}{' '}
              {productions.length === 1 ? 'preparación' : 'preparaciones'}.
            </p>
          </div>
        </div>
      </div>

      {account && legacyLocal && (
        <section
          className="card flex flex-col gap-4 border-apricot-300 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
          aria-labelledby="locales-title"
        >
          <div>
            <h2 id="locales-title" className="section-title">
              Datos guardados antes en este dispositivo
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
              Encontramos {describeData(legacyLocal)} en este navegador que
              todavía no están en tu cuenta. Puedes subirlos; reemplazarán a
              los datos que tengas ahora en la nube.
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setConfirmLegacyUpload(true)}
              disabled={legacyUploading}
            >
              {legacyUploading ? 'Subiendo datos…' : 'Subir datos locales'}
            </button>
            {legacyUploading && cloudError && (
              <p className="text-xs leading-relaxed text-danger">
                No se pudo completar. Usa «Reintentar» en el aviso superior.
              </p>
            )}
          </div>
        </section>
      )}

      {legacyMessage && (
        <p
          role="status"
          className="flex items-start gap-2 rounded-2xl bg-success/10 px-4 py-3 text-sm text-success"
        >
          <CheckIcon className="mt-0.5 size-4 shrink-0" />
          {legacyMessage}
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card flex flex-col p-5 sm:p-6" aria-labelledby="exportar-title">
          <h2 id="exportar-title" className="section-title">
            Exportar respaldo
          </h2>
          <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
            Descarga un archivo JSON con todos tus ingredientes, recetas,
            compras y preparaciones. Guárdalo en un lugar seguro para tener una
            copia extra de tu trabajo.
          </p>
          <div className="mt-5">
            <button type="button" className="btn btn-primary" onClick={handleExport}>
              <BackupIcon className="size-4" />
              Exportar respaldo JSON
            </button>
          </div>
          {exportMessage && (
            <p
              role="status"
              className="mt-4 flex items-start gap-2 rounded-2xl bg-success/10 px-4 py-3 text-sm text-success"
            >
              <CheckIcon className="mt-0.5 size-4 shrink-0" />
              {exportMessage}
            </p>
          )}
        </section>

        <section className="card flex flex-col p-5 sm:p-6" aria-labelledby="importar-title">
          <h2 id="importar-title" className="section-title">
            Importar respaldo
          </h2>
          <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
            Selecciona un archivo JSON exportado por DulceCostos. Antes de
            reemplazar tus datos actuales validaremos su estructura y te
            pediremos confirmación.
          </p>
          <div className="mt-5">
            <input
              ref={fileInputRef}
              id="backup-file"
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={handleFileChange}
            />
            <label htmlFor="backup-file" className="btn btn-dark cursor-pointer">
              <BackupIcon className="size-4 rotate-180" />
              Elegir archivo JSON
            </label>
          </div>
          {importError && (
            <p
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger"
            >
              <AlertIcon className="mt-0.5 size-4 shrink-0" />
              <span>
                {importError} Tus datos actuales no se modificaron.
              </span>
            </p>
          )}
          {successMessage && (
            <p
              role="status"
              className="mt-4 flex items-start gap-2 rounded-2xl bg-success/10 px-4 py-3 text-sm text-success"
            >
              <CheckIcon className="mt-0.5 size-4 shrink-0" />
              {successMessage}
            </p>
          )}
        </section>
      </div>

      <section className="rounded-3xl border border-peach-200 bg-peach-50/70 p-5 sm:p-6">
        <h2 className="font-display text-xl text-chocolate-900">
          {account
            ? 'Tus datos están en tu cuenta'
            : 'Importante: tus datos viven solo aquí'}
        </h2>
        <ul className="mt-3 space-y-2 text-sm leading-relaxed text-chocolate-700">
          {account ? (
            <>
              <li className="flex gap-2">
                <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-caramel-500" />
                <span>
                  Ingredientes, recetas, compras y preparaciones se guardan en
                  la nube (Supabase) y solo tu cuenta puede verlos.
                </span>
              </li>
              <li className="flex gap-2">
                <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-caramel-500" />
                <span>
                  Al iniciar sesión con tu correo en otro celular o computadora
                  verás los mismos datos. Los cambios se guardan automáticamente.
                </span>
              </li>
              <li className="flex gap-2">
                <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-caramel-500" />
                <span>
                  Si no hay conexión, los cambios quedan pendientes en esa
                  pantalla y se reintenta el envío. Exporta un respaldo de vez
                  en cuando como copia adicional.
                </span>
              </li>
            </>
          ) : (
            <>
              <li className="flex gap-2">
                <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-caramel-500" />
                <span>
                  Ingredientes, recetas, compras y preparaciones se guardan en el
                  almacenamiento local de este navegador, en este dispositivo.
                </span>
              </li>
              <li className="flex gap-2">
                <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-caramel-500" />
                <span>
                  No hay cuentas ni sincronización: los cambios no aparecen en
                  otros celulares, computadoras ni navegadores.
                </span>
              </li>
              <li className="flex gap-2">
                <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-caramel-500" />
                <span>
                  Si borras los datos del navegador o desinstalas la aplicación,
                  podrías perder tu información. Exporta un respaldo con frecuencia.
                </span>
              </li>
            </>
          )}
        </ul>
      </section>

      {pendingImport && (
        <ConfirmDialog
          title="¿Reemplazar tus datos actuales?"
          confirmLabel="Reemplazar datos"
          cancelLabel="Cancelar"
          danger={false}
          onConfirm={handleConfirmImport}
          onCancel={() => setPendingImport(null)}
        >
          <p>
            El archivo «{pendingImport.fileName}» es válido y contiene{' '}
            <strong>
              {pendingImport.data.ingredients.length}{' '}
              {pendingImport.data.ingredients.length === 1
                ? 'ingrediente'
                : 'ingredientes'}
            </strong>{' '}
            y{' '}
            <strong>
              {pendingImport.data.recipes.length}{' '}
              {pendingImport.data.recipes.length === 1 ? 'receta' : 'recetas'}
            </strong>
            {pendingImport.data.purchases.length > 0 && (
              <>
                ,{' '}
                <strong>
                  {pendingImport.data.purchases.length}{' '}
                  {pendingImport.data.purchases.length === 1
                    ? 'compra'
                    : 'compras'}
                </strong>
              </>
            )}
            {pendingImport.data.productions.length > 0 && (
              <>
                {' '}
                y{' '}
                <strong>
                  {pendingImport.data.productions.length}{' '}
                  {pendingImport.data.productions.length === 1
                    ? 'preparación'
                    : 'preparaciones'}
                </strong>
              </>
            )}
            .
          </p>
          <p className="mt-2">
            Al confirmar, se reemplazarán todos los ingredientes, recetas,
            compras y preparaciones que tienes actualmente
            {account ? ' en tu cuenta' : ' en este dispositivo'}. Esta acción no
            se puede deshacer.
          </p>
        </ConfirmDialog>
      )}

      {confirmLegacyUpload && legacyLocal && (
        <ConfirmDialog
          title="¿Subir los datos locales a tu cuenta?"
          confirmLabel="Subir y reemplazar"
          cancelLabel="Cancelar"
          danger={false}
          onConfirm={handleConfirmLegacyUpload}
          onCancel={() => setConfirmLegacyUpload(false)}
        >
          <p>
            Se copiarán {describeData(legacyLocal)} a tu cuenta. Los datos que
            tengas ahora en la nube se reemplazarán por estos.
          </p>
          <p className="mt-2">
            Esta acción no se puede deshacer. La copia local de este navegador
            se conserva hasta que la subida termine correctamente.
          </p>
        </ConfirmDialog>
      )}
    </div>
  )
}
