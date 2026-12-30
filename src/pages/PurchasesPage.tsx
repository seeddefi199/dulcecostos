import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import type { ProductionRecord, Purchase } from '../types'
import { useAppStore, type PurchaseInput } from '../state/AppStore'
import { computeStock, formatBaseQuantity } from '../lib/inventory'
import {
  formatBs,
  formatDateTimeDisplay,
  formatDecimal,
  formatDisplayDate,
} from '../lib/format'
import { UNIT_LABELS, unitDimension } from '../lib/units'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { PurchaseFormModal } from '../components/PurchaseFormModal'
import {
  AlertIcon,
  CartIcon,
  CheckIcon,
  EditIcon,
  PlusIcon,
  TrashIcon,
} from '../components/icons'

type FormState =
  | { mode: 'create' }
  | { mode: 'edit'; purchase: Purchase }
  | null

export function PurchasesPage() {
  const {
    ingredients,
    purchases,
    productions,
    addPurchase,
    updatePurchase,
    deletePurchase,
    deleteProduction,
    account,
  } = useAppStore()
  const [formState, setFormState] = useState<FormState>(null)
  const [deleteTarget, setDeleteTarget] = useState<Purchase | null>(null)
  const [productionTarget, setProductionTarget] =
    useState<ProductionRecord | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const sortedIngredients = useMemo(
    () =>
      [...ingredients].sort((a, b) => a.name.localeCompare(b.name, 'es')),
    [ingredients],
  )

  const stock = useMemo(
    () => computeStock(purchases, productions),
    [purchases, productions],
  )

  const sortedPurchases = useMemo(
    () =>
      [...purchases].sort(
        (a, b) =>
          b.purchaseDate.localeCompare(a.purchaseDate) ||
          b.createdAt.localeCompare(a.createdAt),
      ),
    [purchases],
  )

  const sortedProductions = useMemo(
    () =>
      [...productions].sort((a, b) => b.preparedAt.localeCompare(a.preparedAt)),
    [productions],
  )

  const totalSpent = useMemo(
    () =>
      purchases.reduce(
        (sum, purchase) =>
          sum + (Number.isFinite(purchase.totalPrice) ? purchase.totalPrice : 0),
        0,
      ),
    [purchases],
  )

  const handleSave = (input: PurchaseInput) => {
    if (formState?.mode === 'edit') {
      const result = updatePurchase(formState.purchase.id, input)
      if (!result.ok) return result
      setSuccessMessage('Compra actualizada.')
    } else {
      addPurchase(input)
      setSuccessMessage('Compra registrada en tus existencias.')
    }
    setActionError(null)
    setFormState(null)
    return { ok: true as const }
  }

  const handleConfirmDeletePurchase = () => {
    if (!deleteTarget) return
    const result = deletePurchase(deleteTarget.id)
    if (!result.ok) {
      setActionError(result.error)
      setSuccessMessage(null)
    } else {
      setActionError(null)
      setSuccessMessage('Compra eliminada.')
    }
    setDeleteTarget(null)
  }

  const handleConfirmDeleteProduction = () => {
    if (!productionTarget) return
    deleteProduction(productionTarget.id)
    setActionError(null)
    setSuccessMessage(
      'Preparación eliminada. Los ingredientes volvieron a tus existencias.',
    )
    setProductionTarget(null)
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Tu inventario</p>
          <h1 className="mt-1 text-3xl sm:text-4xl">Compras y existencias</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            Registra lo que compras en tiendas o proveedores y controla cuánto
            insumo te queda. Cada preparación descuenta los ingredientes que
            usa; el sobrante queda disponible para otra receta o pedido.
          </p>
        </div>
        {ingredients.length > 0 ? (
          <button
            type="button"
            className="btn btn-primary self-start sm:self-auto"
            onClick={() => setFormState({ mode: 'create' })}
          >
            <PlusIcon className="size-4" />
            Registrar compra
          </button>
        ) : (
          <Link
            to="/ingredientes"
            className="btn btn-secondary self-start sm:self-auto"
          >
            <PlusIcon className="size-4" />
            Crear ingredientes primero
          </Link>
        )}
      </div>

      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-danger/25 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          <AlertIcon className="mt-0.5 size-4 shrink-0" />
          <p>{actionError}</p>
        </div>
      )}

      {successMessage && (
        <p
          role="status"
          className="flex items-start gap-2 rounded-2xl bg-success/10 px-4 py-3 text-sm text-success"
        >
          <CheckIcon className="mt-0.5 size-4 shrink-0" />
          {successMessage}
        </p>
      )}

      {/* Existencias */}
      <section className="space-y-3" aria-labelledby="existencias-title">
        <div>
          <h2 id="existencias-title" className="section-title">
            Existencias por ingrediente
          </h2>
          <p className="mt-1 text-xs text-muted">
            Total de compras registradas menos lo usado en preparaciones.
          </p>
        </div>

        {sortedIngredients.length === 0 ? (
          <div className="card flex flex-col items-center px-6 py-10 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-peach-50 text-caramel-500">
              <CartIcon className="size-7" />
            </span>
            <h3 className="mt-4 text-xl">Aún no tienes ingredientes</h3>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
              Primero añade tus ingredientes al catálogo; después podrás
              registrar sus compras y existencias.
            </p>
            <Link to="/ingredientes" className="btn btn-primary mt-5">
              Ir a mis ingredientes
            </Link>
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {sortedIngredients.map((ingredient) => {
              const status = stock.get(ingredient.id)
              const dimension = unitDimension(ingredient.purchaseUnit)
              const hasActivity = Boolean(status)
              return (
                <li key={ingredient.id} className="card flex flex-col gap-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="min-w-0 truncate font-sans text-base font-bold text-chocolate-900">
                      {ingredient.name}
                    </h3>
                    {hasActivity && status ? (
                      <span
                        className={`pill shrink-0 ${
                          status.availableBase < 0
                            ? 'bg-danger/10 text-danger'
                            : 'bg-success/10 text-success'
                        }`}
                      >
                        {formatBaseQuantity(
                          status.availableBase,
                          dimension,
                        )}{' '}
                        disponibles
                      </span>
                    ) : (
                      <span className="pill shrink-0 bg-peach-50 text-muted">
                        Sin compras
                      </span>
                    )}
                  </div>
                  {hasActivity && status ? (
                    <>
                      <p className="text-xs text-muted">
                        Comprado:{' '}
                        <span className="font-semibold text-chocolate-700">
                          {formatBaseQuantity(status.purchasedBase, dimension)}
                        </span>{' '}
                        · Usado:{' '}
                        <span className="font-semibold text-chocolate-700">
                          {formatBaseQuantity(status.consumedBase, dimension)}
                        </span>
                      </p>
                      {status.remainingValue !== null && (
                        <p className="text-sm text-chocolate-800">
                          Valor del sobrante:{' '}
                          <span className="font-bold tabular-nums">
                            {formatBs(status.remainingValue)}
                          </span>
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="text-xs text-muted">
                      Compra de referencia:{' '}
                      {formatDecimal(ingredient.purchaseQuantity)}{' '}
                      {UNIT_LABELS[ingredient.purchaseUnit]} por{' '}
                      {formatBs(ingredient.purchasePrice)}. Sin compras
                      registradas.
                    </p>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {/* Compras */}
      <section className="space-y-3" aria-labelledby="compras-title">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="compras-title" className="section-title">
              Compras registradas
            </h2>
            <p className="mt-1 text-xs text-muted">
              {purchases.length}{' '}
              {purchases.length === 1 ? 'compra' : 'compras'} ·{' '}
              {formatBs(totalSpent)} en total
            </p>
          </div>
        </div>

        {purchases.length === 0 ? (
          <p className="card px-5 py-8 text-center text-sm text-muted">
            {ingredients.length > 0
              ? 'Aún no has registrado compras. Añade la primera con su fecha, tienda o proveedor y detalle.'
              : 'Cuando tengas ingredientes en tu catálogo podrás registrar aquí lo que compres.'}
          </p>
        ) : (
          <ul className="space-y-3">
            {sortedPurchases.map((purchase) => (
              <li
                key={purchase.id}
                className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="min-w-0">
                  <h3 className="font-sans text-base font-bold text-chocolate-900">
                    {purchase.ingredientName}
                  </h3>
                  <p className="mt-1 text-sm text-muted">
                    {formatDisplayDate(purchase.purchaseDate)} ·{' '}
                    {purchase.supplier}
                  </p>
                  {purchase.detail && (
                    <p className="mt-1 text-sm text-chocolate-700">
                      {purchase.detail}
                    </p>
                  )}
                </div>
                <div className="flex flex-col gap-3 sm:items-end">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="pill bg-peach-50 text-chocolate-800">
                      {formatDecimal(purchase.quantity)}{' '}
                      {UNIT_LABELS[purchase.unit]}
                    </span>
                    <span className="font-bold tabular-nums text-chocolate-900">
                      {formatBs(purchase.totalPrice)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm flex-1 sm:flex-none"
                      onClick={() => setFormState({ mode: 'edit', purchase })}
                    >
                      <EditIcon className="size-4" />
                      Editar
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm flex-1 text-danger hover:bg-danger/10 sm:flex-none"
                      onClick={() => setDeleteTarget(purchase)}
                    >
                      <TrashIcon className="size-4" />
                      Eliminar
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Preparaciones */}
      <section className="space-y-3" aria-labelledby="preparaciones-title">
        <div>
          <h2 id="preparaciones-title" className="section-title">
            Preparaciones registradas
          </h2>
          <p className="mt-1 text-xs text-muted">
            Cada preparación descuenta sus ingredientes de las existencias. El
            sobrante sigue disponible para otras recetas o pedidos.
          </p>
        </div>

        {sortedProductions.length === 0 ? (
          <p className="card px-5 py-8 text-center text-sm text-muted">
            Aún no has registrado preparaciones. En «Mis recetas» pulsa
            «Registrar preparación» en una receta guardada para descontar sus
            ingredientes.
          </p>
        ) : (
          <ul className="space-y-3">
            {sortedProductions.map((production) => (
              <li
                key={production.id}
                className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between sm:p-5"
              >
                <div className="min-w-0">
                  <h3 className="font-sans text-base font-bold text-chocolate-900">
                    {production.recipeName}
                  </h3>
                  <p className="mt-0.5 text-xs text-muted">
                    {formatDateTimeDisplay(production.preparedAt)}
                  </p>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {production.items.map((item, index) => (
                      <li
                        key={`${item.ingredientId}-${index}`}
                        className="pill bg-peach-50 text-chocolate-800"
                      >
                        {formatDecimal(item.usedQuantity)}{' '}
                        {UNIT_LABELS[item.usedUnit]} de {item.name}
                      </li>
                    ))}
                  </ul>
                  {production.note && (
                    <p className="mt-2 text-sm text-chocolate-700">
                      Nota: {production.note}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm shrink-0 self-start text-danger hover:bg-danger/10"
                  onClick={() => setProductionTarget(production)}
                >
                  <TrashIcon className="size-4" />
                  Eliminar
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="text-center text-xs leading-relaxed text-muted">
        {account
          ? 'Las compras y preparaciones se guardan en tu cuenta y se sincronizan entre dispositivos.'
          : 'Las compras y preparaciones se guardan solo en este dispositivo.'}{' '}
        Lo que compras aquí sirve para controlar existencias: el costo de las
        recetas usa el precio de referencia de cada ingrediente en el catálogo.
      </p>

      {formState && (
        <PurchaseFormModal
          title={
            formState.mode === 'edit' ? 'Editar compra' : 'Registrar compra'
          }
          ingredients={sortedIngredients}
          initial={formState.mode === 'edit' ? formState.purchase : null}
          submitLabel={
            formState.mode === 'edit' ? 'Guardar cambios' : 'Guardar compra'
          }
          onSave={handleSave}
          onClose={() => setFormState(null)}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={`¿Eliminar la compra de «${deleteTarget.ingredientName}»?`}
          confirmLabel="Eliminar compra"
          onConfirm={handleConfirmDeletePurchase}
          onCancel={() => setDeleteTarget(null)}
        >
          <p>
            {formatDisplayDate(deleteTarget.purchaseDate)} ·{' '}
            {deleteTarget.supplier} · {formatDecimal(deleteTarget.quantity)}{' '}
            {UNIT_LABELS[deleteTarget.unit]} por{' '}
            {formatBs(deleteTarget.totalPrice)}.
          </p>
          <p className="mt-2">
            Esta acción no se puede deshacer. Si parte de la cantidad ya se usó
            en preparaciones registradas, no se podrá eliminar.
          </p>
        </ConfirmDialog>
      )}

      {productionTarget && (
        <ConfirmDialog
          title={`¿Eliminar la preparación de «${productionTarget.recipeName}»?`}
          confirmLabel="Eliminar preparación"
          onConfirm={handleConfirmDeleteProduction}
          onCancel={() => setProductionTarget(null)}
        >
          <p>
            Los ingredientes usados volverán a estar disponibles en tus
            existencias. Esta acción no se puede deshacer.
          </p>
        </ConfirmDialog>
      )}
    </div>
  )
}
