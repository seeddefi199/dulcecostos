import { NavLink, Outlet } from 'react-router-dom'
import { useAppStore } from '../state/AppStore'
import {
  BackupIcon,
  BasketIcon,
  CartIcon,
  CloseIcon,
  HomeIcon,
  RecipesIcon,
} from './icons'
import type { ComponentType, SVGProps } from 'react'

interface NavItem {
  to: string
  label: string
  icon: ComponentType<SVGProps<SVGSVGElement>>
  end?: boolean
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Inicio', icon: HomeIcon, end: true },
  { to: '/recetas', label: 'Recetas', icon: RecipesIcon },
  { to: '/ingredientes', label: 'Ingredientes', icon: BasketIcon },
  { to: '/compras', label: 'Compras', icon: CartIcon },
  { to: '/respaldo', label: 'Respaldo', icon: BackupIcon },
]

export function AppLayout() {
  const {
    storageWarning,
    dismissWarning,
    cloudError,
    cloudStatus,
    retryCloudSync,
    account,
  } = useAppStore()

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-peach-100/80 bg-cream/85 backdrop-blur-md">
        <div className="mx-auto flex h-[4.25rem] w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <NavLink to="/" className="flex items-center gap-3" aria-label="Calculadora de Costos, ir al inicio">
            <img
              src="./logo.png"
              alt="Logo de Sweet Factory"
              className="size-11 rounded-full border border-peach-200 bg-peach-200 object-cover shadow-sm"
            />
            <span className="flex flex-col">
              <span className="font-display text-lg leading-none font-bold text-chocolate-900 sm:text-[1.35rem]">
                Calculadora de Costos
              </span>
              <span className="mt-1 text-[0.62rem] font-bold tracking-[0.2em] text-caramel-500 uppercase">
                Sweet Factory
              </span>
            </span>
          </NavLink>

          <nav aria-label="Navegación principal" className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-chocolate-900 text-peach-50'
                      : 'text-chocolate-700 hover:bg-peach-50'
                  }`
                }
              >
                <Icon className="size-4" />
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      {storageWarning && (
        <div className="mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6">
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-chocolate-800"
          >
            <p className="flex-1 leading-relaxed">{storageWarning}</p>
            <button
              type="button"
              onClick={dismissWarning}
              aria-label="Cerrar aviso"
              className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted hover:bg-peach-100"
            >
              <CloseIcon className="size-4" />
            </button>
          </div>
        </div>
      )}

      {cloudError && (
        <div className="mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6">
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-2xl border border-danger/25 bg-danger/10 px-4 py-3 text-sm text-chocolate-800 sm:flex-row sm:items-center"
          >
            <p className="flex-1 leading-relaxed">
              <strong className="font-semibold">No se pudo guardar en la nube.</strong>{' '}
              {cloudError} Tus cambios siguen abiertos en esta pantalla.
            </p>
            <button
              type="button"
              onClick={retryCloudSync}
              disabled={cloudStatus === 'syncing'}
              className="btn btn-secondary btn-sm shrink-0 self-start sm:self-auto"
            >
              {cloudStatus === 'syncing' ? 'Reintentando…' : 'Reintentar'}
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-28 sm:px-6 md:pt-8 md:pb-12">
        <Outlet />
      </main>

      <footer className="hidden border-t border-peach-100/80 py-5 md:block">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-1 px-6 text-xs text-muted sm:flex-row">
          <span>
            DulceCostos · Hecho para <strong className="font-semibold text-chocolate-700">Sweet Factory</strong>
          </span>
          <span>
            {account
              ? cloudStatus === 'syncing'
                ? 'Sincronizando tus datos con la nube…'
                : 'Tus datos se guardan en tu cuenta y se sincronizan entre dispositivos.'
              : 'Los datos se guardan solo en este dispositivo.'}
          </span>
        </div>
      </footer>

      <nav
        aria-label="Navegación inferior"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-peach-100 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 py-2.5 text-[0.62rem] font-semibold transition-colors ${
                  isActive ? 'text-caramel-500' : 'text-muted hover:text-chocolate-700'
                }`
              }
            >
              <Icon className="size-5" />
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
