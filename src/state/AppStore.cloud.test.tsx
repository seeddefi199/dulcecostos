import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { AppData } from '../types'
import type { CollectionChange } from '../lib/cloud'
import {
  AppStoreProvider,
  useAppStore,
  type CloudAdapter,
} from './AppStore'

const EMPTY: AppData = {
  ingredients: [],
  recipes: [],
  purchases: [],
  productions: [],
}

function Probe() {
  const store = useAppStore()
  return (
    <div>
      <span data-testid="count">{store.ingredients.length}</span>
      <span data-testid="status">{store.cloudStatus}</span>
      <span data-testid="error">{store.cloudError ?? ''}</span>
      <span data-testid="account">{store.account?.email ?? ''}</span>
      <button
        type="button"
        onClick={() =>
          store.addIngredient({
            name: 'Azúcar',
            purchaseQuantity: 1,
            purchaseUnit: 'kg',
            purchasePrice: 10,
          })
        }
      >
        Agregar
      </button>
      <button
        type="button"
        onClick={() => {
          const first = store.ingredients[0]
          if (first) store.deleteIngredient(first.id)
        }}
      >
        Eliminar
      </button>
      <button type="button" onClick={() => store.retryCloudSync()}>
        Reintentar
      </button>
    </div>
  )
}

function setup(applyChanges: CloudAdapter['applyChanges']) {
  const signOut = vi.fn(async () => {})
  const adapter: CloudAdapter = {
    userId: 'user-1',
    email: 'duena@ejemplo.com',
    applyChanges,
    signOut,
  }
  render(
    <AppStoreProvider cloud={adapter} initialData={EMPTY}>
      <Probe />
    </AppStoreProvider>,
  )
  return { signOut }
}

describe('sincronización en la nube del AppStore', () => {
  it('envía altas y bajas como cambios mínimos sin usar localStorage', async () => {
    const user = userEvent.setup()
    const calls: CollectionChange[][] = []
    setup(async (changes) => {
      calls.push(changes)
      return null
    })

    expect(screen.getByTestId('account')).toHaveTextContent('duena@ejemplo.com')

    await user.click(screen.getByRole('button', { name: 'Agregar' }))

    await waitFor(() => expect(calls).toHaveLength(1))
    expect(calls[0]).toHaveLength(1)
    expect(calls[0][0].collection).toBe('ingredients')
    expect(calls[0][0].deletes).toEqual([])
    expect(calls[0][0].upserts).toHaveLength(1)
    expect(calls[0][0].upserts[0].data).toMatchObject({
      name: 'Azúcar',
      purchaseQuantity: 1,
      purchasePrice: 10,
    })
    await waitFor(() =>
      expect(screen.getByTestId('status')).toHaveTextContent('synced'),
    )
    expect(window.localStorage.length).toBe(0)

    await user.click(screen.getByRole('button', { name: 'Eliminar' }))

    await waitFor(() => expect(calls).toHaveLength(2))
    expect(calls[1][0].collection).toBe('ingredients')
    expect(calls[1][0].upserts).toEqual([])
    expect(calls[1][0].deletes).toHaveLength(1)
    expect(screen.getByTestId('count')).toHaveTextContent('0')
  })

  it('muestra el error y permite reintentar sin perder los cambios', async () => {
    const user = userEvent.setup()
    const calls: CollectionChange[][] = []
    let shouldFail = true
    setup(async (changes) => {
      calls.push(changes)
      return shouldFail ? 'No se pudo conectar con la nube.' : null
    })

    await user.click(screen.getByRole('button', { name: 'Agregar' }))

    await waitFor(() =>
      expect(screen.getByTestId('status')).toHaveTextContent('error'),
    )
    expect(screen.getByTestId('error')).toHaveTextContent(
      'No se pudo conectar con la nube.',
    )
    expect(screen.getByTestId('count')).toHaveTextContent('1')

    shouldFail = false
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    await waitFor(() =>
      expect(screen.getByTestId('status')).toHaveTextContent('synced'),
    )
    expect(screen.getByTestId('error')).toHaveTextContent('')
    expect(calls).toHaveLength(2)
    expect(calls[1][0].upserts).toHaveLength(1)
    expect(screen.getByTestId('count')).toHaveTextContent('1')
  })
})
