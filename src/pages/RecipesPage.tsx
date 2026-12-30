import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Recipe } from '../types'
import { useAppStore } from '../state/AppStore'
import { RecipeCard } from '../components/RecipeCard'
import { RegisterProductionModal } from '../components/RegisterProductionModal'
import { CheckIcon, PlusIcon, RecipesIcon, SearchIcon } from '../components/icons'

export function RecipesPage() {
  const { recipes, ingredients } = useAppStore()
  const [search, setSearch] = useState('')
  const [productionRecipe, setProductionRecipe] = useState<Recipe | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    const sorted = [...recipes].sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt),
    )
    if (!query) return sorted
    return sorted.filter((recipe) => recipe.name.toLowerCase().includes(query))
  }, [recipes, search])

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Sweet Factory</p>
          <h1 className="mt-1 text-3xl sm:text-4xl">Mis recetas</h1>
          <p className="mt-2 text-sm text-muted">
            Guarda tus recetas y revisa su costo y rentabilidad cuando quieras.
          </p>
        </div>
        <Link to="/recetas/nueva" className="btn btn-primary self-start sm:self-auto">
          <PlusIcon className="size-4" />
          Nueva receta
        </Link>
      </div>

      {feedback && (
        <p
          role="status"
          className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl bg-success/10 px-4 py-3 text-sm text-success"
        >
          <CheckIcon className="size-4 shrink-0" />
          <span>{feedback}</span>
          <Link
            to="/compras"
            className="font-semibold underline underline-offset-2 hover:text-success/80"
          >
            Ver existencias
          </Link>
        </p>
      )}

      {recipes.length === 0 ? (
        <div className="card flex flex-col items-center px-6 py-12 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-peach-50 text-caramel-500">
            <RecipesIcon className="size-7" />
          </span>
          <h2 className="mt-4 text-xl">Aún no tienes recetas guardadas</h2>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
            Empieza creando una receta. Podrás añadir ingredientes de tu
            catálogo o crear ingredientes nuevos en el momento.
          </p>
          <Link to="/recetas/nueva" className="btn btn-primary mt-5">
            <PlusIcon className="size-4" />
            Crear mi primera receta
          </Link>
        </div>
      ) : (
        <>
          <div className="relative max-w-md">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted" />
            <input
              type="search"
              className="field-input pl-11"
              placeholder="Buscar receta por nombre…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Buscar receta"
            />
          </div>

          {filtered.length === 0 ? (
            <p className="card px-5 py-8 text-center text-sm text-muted">
              No se encontraron recetas con «{search.trim()}».
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((recipe) => (
                <RecipeCard
                  key={recipe.id}
                  recipe={recipe}
                  ingredients={ingredients}
                  onRegisterProduction={(target) => {
                    setFeedback(null)
                    setProductionRecipe(target)
                  }}
                />
              ))}
            </div>
          )}
        </>
      )}

      {productionRecipe && (
        <RegisterProductionModal
          recipe={productionRecipe}
          onRegistered={(record) => {
            setProductionRecipe(null)
            setFeedback(
              `Preparación de «${record.recipeName}» registrada. Sus ingredientes se descontaron de tus existencias.`,
            )
          }}
          onClose={() => setProductionRecipe(null)}
        />
      )}
    </div>
  )
}
