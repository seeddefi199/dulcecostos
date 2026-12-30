import { Link } from 'react-router-dom'
import { useAppStore } from '../state/AppStore'
import { RecipeCard } from '../components/RecipeCard'
import {
  BackupIcon,
  BasketIcon,
  CartIcon,
  ChevronRightIcon,
  PlusIcon,
  RecipesIcon,
} from '../components/icons'

export function HomePage() {
  const { ingredients, recipes, purchases, productions, account } =
    useAppStore()

  const recentRecipes = [...recipes]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 6)

  const quickLinks = [
    {
      to: '/recetas',
      title: 'Mis recetas',
      description: `${recipes.length} ${recipes.length === 1 ? 'receta guardada' : 'recetas guardadas'}`,
      icon: RecipesIcon,
    },
    {
      to: '/ingredientes',
      title: 'Mis ingredientes',
      description: `${ingredients.length} ${ingredients.length === 1 ? 'ingrediente en tu catálogo' : 'ingredientes en tu catálogo'}`,
      icon: BasketIcon,
    },
    {
      to: '/compras',
      title: 'Compras y existencias',
      description: `${purchases.length} ${purchases.length === 1 ? 'compra' : 'compras'} · ${productions.length} ${productions.length === 1 ? 'preparación' : 'preparaciones'}`,
      icon: CartIcon,
    },
    {
      to: '/respaldo',
      title: 'Respaldo de datos',
      description: 'Exporta o importa tu información',
      icon: BackupIcon,
    },
  ]

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-[2rem] border border-peach-200/70 bg-gradient-to-br from-peach-50 via-peach-100 to-peach-200/70 px-6 py-8 sm:px-10 sm:py-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-16 size-56 rounded-full bg-white/35"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -bottom-24 size-64 rounded-full border border-caramel-500/15"
        />
        <div className="relative flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xl">
            <p className="eyebrow">Repostería · Costos y rentabilidad</p>
            <h1 className="mt-2 text-4xl leading-[1.05] sm:text-5xl">
              Cada receta,
              <br />
              con costos claros.
            </h1>
            <p className="mt-4 max-w-md text-base leading-relaxed text-chocolate-700">
              Calcula cuánto cuesta producir tus postres y cuánto ganas al
              venderlos. Un espacio cálido de{' '}
              <strong className="font-semibold text-chocolate-900">
                Sweet Factory
              </strong>{' '}
              para tus recetas de todos los días.
            </p>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              <Link to="/recetas/nueva" className="btn btn-dark">
                <PlusIcon className="size-4" />
                Nueva receta
              </Link>
              <Link to="/recetas" className="btn btn-secondary">
                Ver mis recetas
              </Link>
            </div>
          </div>
          <div className="hidden shrink-0 md:block">
            <div className="flex size-44 items-center justify-center rounded-full bg-white/55 shadow-inner ring-1 ring-white/70 lg:size-52">
              <img
                src="./logo.png"
                alt="Sweet Factory, repostería"
                className="size-36 rounded-full border-4 border-white/80 shadow-lg lg:size-44"
              />
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Accesos rápidos" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {quickLinks.map(({ to, title, description, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="card group flex items-center gap-4 p-4 transition-all hover:-translate-y-0.5 hover:border-apricot-300 sm:p-5"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-peach-50 text-caramel-500">
              <Icon className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-lg font-bold text-chocolate-900">
                {title}
              </span>
              <span className="block text-xs text-muted">{description}</span>
            </span>
            <ChevronRightIcon className="size-4 shrink-0 text-apricot-400 transition-transform group-hover:translate-x-0.5" />
          </Link>
        ))}
      </section>

      <section aria-labelledby="recent-recipes-title" className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Tu recetario</p>
            <h2 id="recent-recipes-title" className="section-title mt-1">
              Recetas recientes
            </h2>
          </div>
          {recipes.length > 0 && (
            <Link
              to="/recetas"
              className="text-sm font-semibold text-caramel-500 hover:text-caramel-600"
            >
              Ver todas
            </Link>
          )}
        </div>

        {recentRecipes.length === 0 ? (
          <div className="card flex flex-col items-center px-6 py-10 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-peach-50 text-caramel-500">
              <RecipesIcon className="size-7" />
            </span>
            <h3 className="mt-4 text-xl">Tu recetario está esperando</h3>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
              Crea tu primera receta para descubrir el costo por unidad, la
              ganancia y el margen de tus postres.
            </p>
            <Link to="/recetas/nueva" className="btn btn-primary mt-5">
              <PlusIcon className="size-4" />
              Crear mi primera receta
            </Link>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {recentRecipes.map((recipe) => (
              <RecipeCard
                key={recipe.id}
                recipe={recipe}
                ingredients={ingredients}
              />
            ))}
          </div>
        )}
      </section>

      <p className="text-center text-xs leading-relaxed text-muted">
        {account
          ? 'Tus recetas, ingredientes, compras y preparaciones se guardan en tu cuenta y se sincronizan entre dispositivos. También puedes exportar un respaldo.'
          : 'Tus recetas, ingredientes, compras y preparaciones se guardan solo en este dispositivo y no se sincronizan automáticamente. Recuerda exportar un respaldo.'}
      </p>
    </div>
  )
}
