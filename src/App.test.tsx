import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { App } from './App'
import { AppStoreProvider } from './state/AppStore'
import { STORAGE_KEY } from './lib/storage'
import type { AppData, Backup } from './types'

function renderApp(initialPath = '/') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <AppStoreProvider>
        <App />
      </AppStoreProvider>
    </MemoryRouter>,
  )
}

function readStorage(): AppData {
  return JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}') as AppData
}

const seededData: AppData = {
  ingredients: [
    {
      id: 'sugar',
      name: 'Azúcar',
      purchaseQuantity: 1,
      purchaseUnit: 'kg',
      purchasePrice: 120,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ],
  recipes: [],
  purchases: [],
  productions: [],
}

describe('flujo de ingredientes', () => {
  it('crea, edita y elimina un ingrediente con confirmación', async () => {
    const user = userEvent.setup()
    renderApp('/ingredientes')

    expect(
      screen.getByRole('heading', { name: 'Mis ingredientes' }),
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: /añadir ingrediente/i }),
    )
    const dialog = screen.getByRole('dialog')
    await user.type(
      within(dialog).getByLabelText(/nombre del ingrediente/i),
      'Azúcar',
    )
    await user.type(within(dialog).getByLabelText(/cantidad comprada/i), '1')
    await user.type(within(dialog).getByLabelText(/precio total pagado/i), '10')
    await user.click(
      within(dialog).getByRole('button', { name: 'Guardar ingrediente' }),
    )

    expect(await screen.findByText('Azúcar')).toBeInTheDocument()
    expect(screen.getByText(/Bs 10,00/)).toBeInTheDocument()

    // Validación: cantidad cero no guarda
    await user.click(
      screen.getByRole('button', { name: /añadir ingrediente/i }),
    )
    let modal = screen.getByRole('dialog')
    await user.type(
      within(modal).getByLabelText(/nombre del ingrediente/i),
      'Harina',
    )
    await user.type(within(modal).getByLabelText(/cantidad comprada/i), '0')
    await user.type(within(modal).getByLabelText(/precio total pagado/i), '12')
    await user.click(
      within(modal).getByRole('button', { name: 'Guardar ingrediente' }),
    )
    expect(
      within(modal).getByText(/mayor que cero/i),
    ).toBeInTheDocument()
    await user.click(within(modal).getByRole('button', { name: 'Cancelar' }))

    // Editar
    await user.click(screen.getByRole('button', { name: 'Editar' }))
    modal = screen.getByRole('dialog')
    const priceInput = within(modal).getByLabelText(/precio total pagado/i)
    await user.clear(priceInput)
    await user.type(priceInput, '15')
    await user.click(
      within(modal).getByRole('button', { name: 'Guardar cambios' }),
    )
    expect(await screen.findByText(/Bs 15,00/)).toBeInTheDocument()

    // Eliminar con confirmación
    await user.click(screen.getByRole('button', { name: 'Eliminar' }))
    const confirm = screen.getByRole('alertdialog')
    expect(
      within(confirm).getByText(/no se puede deshacer/i),
    ).toBeInTheDocument()
    await user.click(
      within(confirm).getByRole('button', { name: 'Cancelar' }),
    )
    expect(screen.getByText('Azúcar')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Eliminar' }))
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', {
        name: 'Eliminar ingrediente',
      }),
    )
    expect(
      await screen.findByText(/tu catálogo está vacío/i),
    ).toBeInTheDocument()
    expect(readStorage().ingredients).toHaveLength(0)
  })
})

describe('flujo de receta y cálculos en vivo', () => {
  it('crea una receta con ingrediente guardado y nuevo, calcula y persiste', async () => {
    const user = userEvent.setup()
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seededData))
    const view = renderApp('/recetas/nueva')

    await user.type(
      screen.getByLabelText('Nombre de la receta'),
      'Brownies',
    )
    await user.type(
      screen.getByLabelText(/cuántas unidades salen/i),
      '12',
    )
    await user.type(screen.getByLabelText(/precio de venta por unidad/i), '5')

    // Elegir ingrediente guardado
    await user.click(
      screen.getByRole('button', { name: /elegir guardado/i }),
    )
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: /azúcar/i,
      }),
    )

    const sugarRow = screen.getByLabelText('Cantidad usada').closest('li')!
    const sugarQty = within(sugarRow).getByLabelText('Cantidad usada')
    await user.clear(sugarQty)
    await user.type(sugarQty, '200')
    await user.selectOptions(within(sugarRow).getByLabelText('Unidad'), 'g')

    // Azúcar: 200 g de 1 kg a Bs 120 => Bs 24. Total 24 / 12 = Bs 2,00
    const results = screen.getByRole('complementary', {
      name: /resumen de costos/i,
    })
    expect(within(sugarRow).getByText('Bs 24,00')).toBeInTheDocument()
    expect(within(results).getByText('60,00%')).toBeInTheDocument()
    expect(within(results).getByText('Bs 36,00')).toBeInTheDocument()

    // Costo adicional
    await user.click(
      screen.getByRole('button', { name: /añadir costo adicional/i }),
    )
    await user.type(screen.getByLabelText('Descripción'), 'Envases')
    await user.type(screen.getByLabelText('Importe total (Bs)'), '6')
    expect(within(results).getByText('50,00%')).toBeInTheDocument()

    // Margen objetivo => precio sugerido: 2,5 / (1 - 0,4) = 4,1666 => Bs 4,17
    await user.type(screen.getByLabelText(/margen objetivo/i), '40')
    expect(screen.getByTestId('highlight-value')).toHaveTextContent('Bs 4,17')

    // Crear ingrediente nuevo desde la receta
    await user.click(screen.getByRole('button', { name: /crear nuevo/i }))
    const createDialog = screen.getByRole('dialog')
    await user.type(
      within(createDialog).getByLabelText(/nombre del ingrediente/i),
      'Chocolate',
    )
    await user.type(
      within(createDialog).getByLabelText(/cantidad comprada/i),
      '500',
    )
    await user.selectOptions(
      within(createDialog).getByLabelText('Unidad'),
      'g',
    )
    await user.type(
      within(createDialog).getByLabelText(/precio total pagado/i),
      '35',
    )
    await user.click(
      within(createDialog).getByRole('button', { name: 'Guardar ingrediente' }),
    )

    const qtyInputs = screen.getAllByLabelText('Cantidad usada')
    expect(qtyInputs).toHaveLength(2)
    const chocolateRow = qtyInputs[1].closest('li')!
    expect(within(chocolateRow).getByText('Chocolate')).toBeInTheDocument()
    expect(within(chocolateRow).getByText('Del catálogo')).toBeInTheDocument()
    await user.clear(qtyInputs[1])
    await user.type(qtyInputs[1], '200')
    // Chocolate: 200 g de 500 g a Bs 35 => Bs 14. Total 38 + 6 = 44
    expect(within(chocolateRow).getByText('Bs 14,00')).toBeInTheDocument()
    // Costo unitario 44 / 12 = 3,6666; sugerido con 40% = 6,1111 => Bs 6,11
    expect(screen.getByTestId('highlight-value')).toHaveTextContent('Bs 6,11')

    await user.click(screen.getByRole('button', { name: 'Guardar receta' }))
    await screen.findByRole('heading', { name: 'Mis recetas' })
    expect(await screen.findByText('Brownies')).toBeInTheDocument()

    const stored = readStorage()
    expect(stored.recipes).toHaveLength(1)
    expect(stored.ingredients).toHaveLength(2)
    expect(stored.recipes[0].ingredients).toHaveLength(2)

    // Persistencia al volver a montar
    view.unmount()
    renderApp('/recetas')
    expect(await screen.findByText('Brownies')).toBeInTheDocument()
  })

  it('valida campos obligatorios antes de guardar', async () => {
    const user = userEvent.setup()
    renderApp('/recetas/nueva')
    await user.click(screen.getByRole('button', { name: 'Guardar receta' }))
    expect(
      await screen.findByText('Escribe un nombre para la receta.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Indica cuántas unidades salen de la receta (mayor que cero).',
      ),
    ).toBeInTheDocument()
    expect(readStorage().recipes ?? []).toHaveLength(0)
  })
})

describe('eliminación de ingrediente vinculado', () => {
  it('conserva la receta con copia independiente y su costo', async () => {
    const user = userEvent.setup()
    const data: AppData = {
      ingredients: [
        {
          id: 'sugar',
          name: 'Azúcar',
          purchaseQuantity: 1,
          purchaseUnit: 'kg',
          purchasePrice: 10,
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
      recipes: [
        {
          id: 'rec-1',
          name: 'Brownies',
          yieldQuantity: 12,
          salePricePerUnit: 5,
          ingredients: [
            {
              id: 'line-1',
              ingredientId: 'sugar',
              name: 'Azúcar',
              usedQuantity: 200,
              usedUnit: 'g',
              purchaseQuantitySnapshot: 1,
              purchaseUnitSnapshot: 'kg',
              purchasePriceSnapshot: 10,
            },
          ],
          additionalCosts: [{ id: 'a1', description: 'Envases', amount: 6 }],
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
      purchases: [],
      productions: [],
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    const view = renderApp('/ingredientes')

    await user.click(screen.getByRole('button', { name: 'Eliminar' }))
    const confirm = screen.getByRole('alertdialog')
    expect(within(confirm).getByText(/se usa en 1 receta/i)).toBeInTheDocument()
    await user.click(
      within(confirm).getByRole('button', { name: 'Eliminar ingrediente' }),
    )

    const stored = readStorage()
    expect(stored.ingredients).toHaveLength(0)
    expect(stored.recipes[0].ingredients[0].ingredientId).toBeNull()
    expect(stored.recipes[0].ingredients[0].purchasePriceSnapshot).toBe(10)

    view.unmount()
    renderApp('/recetas/rec-1')
    const results = await screen.findByRole('complementary', {
      name: /resumen de costos/i,
    })
    // Costo unitario: (Bs 2,00 + Bs 6,00) / 12 = 0,6666; margen con venta Bs 5 = 86,67%
    expect(within(results).getByText('86,67%')).toBeInTheDocument()
    expect(
      screen.getByLabelText('Nombre del ingrediente en la receta'),
    ).toHaveValue('Azúcar')
    expect(screen.queryByText('Del catálogo')).not.toBeInTheDocument()
  })
})

describe('respaldo desde la interfaz', () => {
  it('rechaza un archivo inválido sin borrar datos y luego importa uno válido', async () => {
    const user = userEvent.setup()
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seededData))
    renderApp('/respaldo')

    const input = screen.getByLabelText('Elegir archivo JSON')
    await user.upload(
      input,
      new File(['{ esto no es json'], 'malo.json', {
        type: 'application/json',
      }),
    )
    expect(
      await screen.findByText(/no contiene un JSON válido/i),
    ).toBeInTheDocument()
    expect(readStorage().ingredients[0].name).toBe('Azúcar')

    const backup: Backup = {
      app: 'DulceCostos',
      schemaVersion: 1,
      exportedAt: '2026-05-01T12:00:00.000Z',
      ingredients: [
        {
          id: 'flour',
          name: 'Harina',
          purchaseQuantity: 1000,
          purchaseUnit: 'g',
          purchasePrice: 12,
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
      recipes: [],
      purchases: [],
      productions: [],
    }
    await user.upload(
      input,
      new File([JSON.stringify(backup)], 'respaldo.json', {
        type: 'application/json',
      }),
    )
    const confirm = await screen.findByRole('alertdialog')
    expect(within(confirm).getByText(/reemplazarán todos/i)).toBeInTheDocument()
    await user.click(
      within(confirm).getByRole('button', { name: 'Reemplazar datos' }),
    )

    await waitFor(() => {
      expect(
        screen.getByText(/Respaldo importado: 1 ingrediente y 0 recetas/i),
      ).toBeInTheDocument()
    })
    expect(readStorage().ingredients.map((item) => item.name)).toEqual([
      'Harina',
    ])
  })
})

describe('compras, existencias y preparaciones', () => {
  const inventorySeed: AppData = {
    ingredients: [
      {
        id: 'sugar',
        name: 'Azúcar',
        purchaseQuantity: 1,
        purchaseUnit: 'kg',
        purchasePrice: 10,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ],
    recipes: [
      {
        id: 'rec-1',
        name: 'Brownies',
        yieldQuantity: 12,
        salePricePerUnit: 5,
        ingredients: [
          {
            id: 'line-1',
            ingredientId: 'sugar',
            name: 'Azúcar',
            usedQuantity: 200,
            usedUnit: 'g',
            purchaseQuantitySnapshot: 1,
            purchaseUnitSnapshot: 'kg',
            purchasePriceSnapshot: 10,
          },
        ],
        additionalCosts: [],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ],
    purchases: [],
    productions: [],
  }

  it('registra compra, descuenta al preparar, bloquea borrado usado y permite deshacer', async () => {
    const user = userEvent.setup()
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(inventorySeed))

    // Sin compras no se puede registrar la preparación
    let view = renderApp('/recetas')
    await user.click(
      screen.getByRole('button', { name: 'Registrar preparación' }),
    )
    let dialog = screen.getByRole('dialog')
    expect(
      within(dialog).getByText('No hay existencias suficientes'),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: 'Registrar preparación' }),
    ).toBeDisabled()
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }))
    view.unmount()

    // Registrar compra
    view = renderApp('/compras')
    expect(
      screen.getByRole('heading', { name: 'Compras y existencias' }),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /registrar compra/i }))
    dialog = screen.getByRole('dialog')
    expect(within(dialog).getByLabelText('Ingrediente')).toHaveValue('sugar')
    await user.type(
      within(dialog).getByLabelText(/tienda o proveedor/i),
      'Mercado central',
    )
    await user.type(
      within(dialog).getByLabelText(/cantidad comprada/i),
      '2',
    )
    await user.type(
      within(dialog).getByLabelText(/precio total pagado/i),
      '20',
    )
    await user.type(
      within(dialog).getByLabelText(/detalle/i),
      'Bolsa grande',
    )
    await user.click(
      within(dialog).getByRole('button', { name: 'Guardar compra' }),
    )
    expect(
      await screen.findByText('Compra registrada en tus existencias.'),
    ).toBeInTheDocument()
    expect(screen.getByText('2,00 kg disponibles')).toBeInTheDocument()
    const purchaseItem = screen.getByText(/Mercado central/).closest('li')!
    expect(within(purchaseItem).getByText('Bolsa grande')).toBeInTheDocument()
    expect(within(purchaseItem).getByText('Bs 20,00')).toBeInTheDocument()
    expect(within(purchaseItem).getByText('2,00 kg')).toBeInTheDocument()
    const storedAfterPurchase = readStorage()
    expect(storedAfterPurchase.purchases).toHaveLength(1)
    expect(storedAfterPurchase.purchases[0]).toMatchObject({
      supplier: 'Mercado central',
      quantity: 2,
      unit: 'kg',
      totalPrice: 20,
      detail: 'Bolsa grande',
      purchaseDate: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
    })
    view.unmount()

    // Registrar preparación: descuenta 200 g de 2 kg
    view = renderApp('/recetas')
    await user.click(
      screen.getByRole('button', { name: 'Registrar preparación' }),
    )
    dialog = screen.getByRole('dialog')
    expect(
      within(dialog).getByText(
        'Hay existencias suficientes para preparar esta receta.',
      ),
    ).toBeInTheDocument()
    await user.type(within(dialog).getByLabelText(/nota/i), 'Pedido de María')
    await user.click(
      within(dialog).getByRole('button', { name: 'Registrar preparación' }),
    )
    expect(
      await screen.findByText(
        'Preparación de «Brownies» registrada. Sus ingredientes se descontaron de tus existencias.',
      ),
    ).toBeInTheDocument()
    const storedAfterProduction = readStorage()
    expect(storedAfterProduction.productions).toHaveLength(1)
    expect(storedAfterProduction.productions[0]).toMatchObject({
      recipeId: 'rec-1',
      recipeName: 'Brownies',
      note: 'Pedido de María',
      items: [
        {
          ingredientId: 'sugar',
          name: 'Azúcar',
          usedQuantity: 200,
          usedUnit: 'g',
        },
      ],
    })
    view.unmount()

    // Existencias actualizadas y borrado bloqueado si ya se usó
    renderApp('/compras')
    expect(await screen.findByText('1,80 kg disponibles')).toBeInTheDocument()
    const productionsRegion = screen.getByRole('region', {
      name: 'Preparaciones registradas',
    })
    expect(
      within(productionsRegion).getByText('200,00 g de Azúcar'),
    ).toBeInTheDocument()
    expect(
      within(productionsRegion).getByText('Nota: Pedido de María'),
    ).toBeInTheDocument()

    const purchasesRegion = screen.getByRole('region', {
      name: 'Compras registradas',
    })
    await user.click(
      within(purchasesRegion).getByRole('button', { name: 'Eliminar' }),
    )
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', {
        name: 'Eliminar compra',
      }),
    )
    expect(
      await screen.findByText(
        'No puedes eliminar esta compra porque parte de su cantidad ya se usó en preparaciones registradas.',
      ),
    ).toBeInTheDocument()
    expect(readStorage().purchases).toHaveLength(1)

    // Eliminar la preparación devuelve el insumo a existencias
    await user.click(
      within(productionsRegion).getByRole('button', { name: 'Eliminar' }),
    )
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', {
        name: 'Eliminar preparación',
      }),
    )
    expect(
      await screen.findByText(
        'Preparación eliminada. Los ingredientes volvieron a tus existencias.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByText('2,00 kg disponibles')).toBeInTheDocument()
    expect(readStorage().productions).toHaveLength(0)

    // Ahora sí se puede eliminar la compra
    await user.click(
      within(purchasesRegion).getByRole('button', { name: 'Eliminar' }),
    )
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', {
        name: 'Eliminar compra',
      }),
    )
    expect(
      await screen.findByText(
        'Compra eliminada.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByText('Sin compras')).toBeInTheDocument()
    expect(readStorage().purchases).toHaveLength(0)
  })
})
