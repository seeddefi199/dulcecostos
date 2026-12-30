import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div className="card mx-auto flex max-w-lg flex-col items-center px-6 py-12 text-center">
      <p className="eyebrow">DulceCostos</p>
      <h1 className="mt-2 text-3xl">No encontramos esta página</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        Puede que la receta ya no exista o que el enlace sea incorrecto.
      </p>
      <Link to="/" className="btn btn-primary mt-6">
        Volver al inicio
      </Link>
    </div>
  )
}
