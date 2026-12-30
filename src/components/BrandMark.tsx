export function BrandMark({ subtitle }: { subtitle?: string }) {
  return (
    <div className="flex flex-col items-center text-center">
      <img
        src="./logo.png"
        alt="Logo de Sweet Factory"
        className="size-20 rounded-full border border-peach-200 bg-peach-200 object-cover shadow-sm"
      />
      <p className="mt-4 font-display text-2xl font-bold text-chocolate-900">
        Calculadora de Costos
      </p>
      <p className="mt-1 text-[0.68rem] font-bold tracking-[0.2em] text-caramel-500 uppercase">
        Sweet Factory
      </p>
      {subtitle && (
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
          {subtitle}
        </p>
      )}
    </div>
  )
}
