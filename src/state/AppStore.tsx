import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type {
  AppData,
  Ingredient,
  ProductionRecord,
  Purchase,
  PurchaseUnit,
  Recipe,
} from '../types'
import { createId } from '../lib/id'
import {
  STOCK_EPSILON,
  computeStock,
  planProduction,
} from '../lib/inventory'
import { diffData, type CollectionChange } from '../lib/cloud'
import { emptyData, loadFromStorage, saveToStorage } from '../lib/storage'

export interface IngredientInput {
  name: string
  purchaseQuantity: number
  purchaseUnit: PurchaseUnit
  purchasePrice: number
}

export interface PurchaseInput {
  ingredientId: string
  supplier: string
  purchaseDate: string
  detail: string
  quantity: number
  unit: PurchaseUnit
  totalPrice: number
}

export type StoreResult = { ok: true } | { ok: false; error: string }

export type ProductionResult =
  | { ok: true; record: ProductionRecord }
  | { ok: false; error: string }

export type CloudStatus = 'local' | 'synced' | 'syncing' | 'error'

/**
 * Conexión con Supabase que inyecta la capa de nube. En modo local no se
 * pasa y toda la persistencia sigue viviendo en localStorage.
 */
export interface CloudAdapter {
  userId: string
  email: string
  applyChanges: (changes: CollectionChange[]) => Promise<string | null>
  signOut: () => Promise<void>
}

export interface StoreAccount {
  email: string
  signOut: () => Promise<void>
}

interface AppStoreValue {
  ingredients: Ingredient[]
  recipes: Recipe[]
  purchases: Purchase[]
  productions: ProductionRecord[]
  storageWarning: string | null
  dismissWarning: () => void
  cloudStatus: CloudStatus
  cloudError: string | null
  /** Se incrementa cada vez que una sincronización termina correctamente. */
  syncRevision: number
  retryCloudSync: () => void
  account: StoreAccount | null
  addIngredient: (input: IngredientInput) => Ingredient
  updateIngredient: (id: string, input: IngredientInput) => void
  deleteIngredient: (id: string) => void
  saveRecipe: (recipe: Recipe) => void
  deleteRecipe: (id: string) => void
  addPurchase: (input: PurchaseInput) => Purchase
  updatePurchase: (id: string, input: PurchaseInput) => StoreResult
  deletePurchase: (id: string) => StoreResult
  registerProduction: (recipe: Recipe, note: string) => ProductionResult
  deleteProduction: (id: string) => void
  replaceData: (data: AppData) => void
  getIngredientUsageCount: (ingredientId: string) => number
}

const AppStoreContext = createContext<AppStoreValue | null>(null)

function getStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

interface InitialState {
  data: AppData
  warning: string | null
}

function loadInitialState(
  cloud?: CloudAdapter,
  initialData?: AppData,
  initialWarning?: string | null,
): InitialState {
  if (cloud) {
    return {
      data: initialData ?? emptyData(),
      warning: initialWarning ?? null,
    }
  }
  const storage = getStorage()
  if (!storage) {
    return {
      data: emptyData(),
      warning:
        'No se pudo acceder al almacenamiento local del navegador. Los cambios de esta sesión podrían no guardarse.',
    }
  }
  const result = loadFromStorage(storage)
  return { data: result.data, warning: result.warning }
}

export interface AppStoreProviderProps {
  children: ReactNode
  cloud?: CloudAdapter
  initialData?: AppData
  initialWarning?: string | null
}

export function AppStoreProvider({
  children,
  cloud,
  initialData,
  initialWarning,
}: AppStoreProviderProps) {
  const [initial] = useState<InitialState>(() =>
    loadInitialState(cloud, initialData, initialWarning),
  )
  const [data, setData] = useState<AppData>(initial.data)
  const [storageWarning, setStorageWarning] = useState<string | null>(
    initial.warning,
  )
  const [cloudStatus, setCloudStatus] = useState<CloudStatus>(
    cloud ? 'synced' : 'local',
  )
  const [cloudError, setCloudError] = useState<string | null>(null)
  const [syncRevision, setSyncRevision] = useState(0)

  const dataRef = useRef(data)
  const syncedRef = useRef<AppData | null>(
    cloud ? (initialData ?? emptyData()) : null,
  )
  const pendingRef = useRef<AppData | null>(null)
  const runningRef = useRef(false)

  const runCloudSync = useCallback(async () => {
    if (!cloud) return
    if (runningRef.current) return
    runningRef.current = true
    try {
      while (pendingRef.current) {
        const target = pendingRef.current
        pendingRef.current = null
        const base = syncedRef.current ?? emptyData()
        const changes = diffData(base, target)
        if (changes.length === 0) {
          syncedRef.current = target
          setSyncRevision((value) => value + 1)
          continue
        }
        setCloudStatus('syncing')
        const error = await cloud.applyChanges(changes)
        if (error) {
          if (!pendingRef.current) pendingRef.current = target
          setCloudStatus('error')
          setCloudError(error)
          return
        }
        syncedRef.current = target
        setCloudError(null)
        setCloudStatus(pendingRef.current ? 'syncing' : 'synced')
        setSyncRevision((value) => value + 1)
      }
    } finally {
      runningRef.current = false
    }
  }, [cloud])

  const retryCloudSync = useCallback(() => {
    if (!cloud) return
    pendingRef.current = dataRef.current
    void runCloudSync()
  }, [cloud, runCloudSync])

  useEffect(() => {
    dataRef.current = data
  }, [data])

  // Persistencia: en modo nube los cambios se envían a Supabase; en modo
  // local se guardan en localStorage como siempre.
  useEffect(() => {
    if (cloud) {
      pendingRef.current = data
      void runCloudSync()
      return
    }

    const storage = getStorage()
    if (!storage) return
    const saved = saveToStorage(storage, data)
    if (!saved) {
      // Aviso tras intentar persistir en el almacenamiento externo.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStorageWarning(
        'No se pudieron guardar los cambios en este dispositivo. Revisa el espacio disponible del navegador.',
      )
    }
  }, [data, cloud, runCloudSync])

  // Reintenta automáticamente cuando vuelve la conexión.
  useEffect(() => {
    if (!cloud) return
    const handleOnline = () => {
      pendingRef.current = dataRef.current
      void runCloudSync()
    }
    window.addEventListener('online', handleOnline)
    return () => window.removeEventListener('online', handleOnline)
  }, [cloud, runCloudSync])

  const dismissWarning = useCallback(() => setStorageWarning(null), [])

  const addIngredient = useCallback((input: IngredientInput): Ingredient => {
    const now = new Date().toISOString()
    const ingredient: Ingredient = {
      id: createId(),
      name: input.name.trim(),
      purchaseQuantity: input.purchaseQuantity,
      purchaseUnit: input.purchaseUnit,
      purchasePrice: input.purchasePrice,
      createdAt: now,
      updatedAt: now,
    }
    setData((prev) => ({
      ...prev,
      ingredients: [...prev.ingredients, ingredient],
    }))
    return ingredient
  }, [])

  const updateIngredient = useCallback(
    (id: string, input: IngredientInput) => {
      const now = new Date().toISOString()
      setData((prev) => ({
        ...prev,
        ingredients: prev.ingredients.map((ingredient) =>
          ingredient.id === id
            ? {
                ...ingredient,
                name: input.name.trim(),
                purchaseQuantity: input.purchaseQuantity,
                purchaseUnit: input.purchaseUnit,
                purchasePrice: input.purchasePrice,
                updatedAt: now,
              }
            : ingredient,
        ),
      }))
    },
    [],
  )

  const deleteIngredient = useCallback((id: string) => {
    const now = new Date().toISOString()
    setData((prev) => {
      const target = prev.ingredients.find((ingredient) => ingredient.id === id)
      const ingredients = prev.ingredients.filter(
        (ingredient) => ingredient.id !== id,
      )
      if (!target) return { ...prev, ingredients }
      const recipes = prev.recipes.map((recipe) => {
        let changed = false
        const lines = recipe.ingredients.map((line) => {
          if (line.ingredientId !== id) return line
          changed = true
          // Conservar una copia independiente para que la receta no se rompa.
          return {
            ...line,
            ingredientId: null,
            name: target.name,
            purchaseQuantitySnapshot: target.purchaseQuantity,
            purchaseUnitSnapshot: target.purchaseUnit,
            purchasePriceSnapshot: target.purchasePrice,
          }
        })
        return changed ? { ...recipe, ingredients: lines, updatedAt: now } : recipe
      })
      return {
        ...prev,
        ingredients,
        recipes,
        purchases: prev.purchases.filter(
          (purchase) => purchase.ingredientId !== id,
        ),
        productions: prev.productions
          .map((production) => ({
            ...production,
            items: production.items.filter(
              (item) => item.ingredientId !== id,
            ),
          }))
          .filter((production) => production.items.length > 0),
      }
    })
  }, [])

  const saveRecipe = useCallback((recipe: Recipe) => {
    const now = new Date().toISOString()
    setData((prev) => {
      const existing = prev.recipes.find((item) => item.id === recipe.id)
      const saved: Recipe = {
        ...recipe,
        name: recipe.name.trim(),
        createdAt: existing ? existing.createdAt : now,
        updatedAt: now,
      }
      return {
        ...prev,
        recipes: existing
          ? prev.recipes.map((item) => (item.id === saved.id ? saved : item))
          : [...prev.recipes, saved],
      }
    })
  }, [])

  const deleteRecipe = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      recipes: prev.recipes.filter((recipe) => recipe.id !== id),
    }))
  }, [])

  const addPurchase = useCallback(
    (input: PurchaseInput): Purchase => {
      const now = new Date().toISOString()
      const ingredient = data.ingredients.find(
        (item) => item.id === input.ingredientId,
      )
      const purchase: Purchase = {
        id: createId(),
        ingredientId: input.ingredientId,
        ingredientName: ingredient?.name ?? 'Ingrediente',
        supplier: input.supplier.trim(),
        purchaseDate: input.purchaseDate,
        detail: input.detail.trim(),
        quantity: input.quantity,
        unit: input.unit,
        totalPrice: input.totalPrice,
        createdAt: now,
        updatedAt: now,
      }
      setData((prev) => ({
        ...prev,
        purchases: [...prev.purchases, purchase],
      }))
      return purchase
    },
    [data.ingredients],
  )

  const updatePurchase = useCallback(
    (id: string, input: PurchaseInput): StoreResult => {
      const target = data.purchases.find((purchase) => purchase.id === id)
      if (!target) return { ok: false, error: 'La compra ya no existe.' }
      const ingredient = data.ingredients.find(
        (item) => item.id === target.ingredientId,
      )
      const updated: Purchase = {
        ...target,
        ingredientName: ingredient?.name ?? target.ingredientName,
        supplier: input.supplier.trim(),
        purchaseDate: input.purchaseDate,
        detail: input.detail.trim(),
        quantity: input.quantity,
        unit: input.unit,
        totalPrice: input.totalPrice,
        updatedAt: new Date().toISOString(),
      }
      const nextData: AppData = {
        ...data,
        purchases: data.purchases.map((purchase) =>
          purchase.id === id ? updated : purchase,
        ),
      }
      const stock = computeStock(
        nextData.purchases,
        nextData.productions,
      ).get(target.ingredientId)
      if (stock && stock.availableBase < -STOCK_EPSILON) {
        return {
          ok: false,
          error:
            'No se puede guardar: la cantidad ya usada en preparaciones supera las compras que quedarían registradas.',
        }
      }
      setData(nextData)
      return { ok: true }
    },
    [data],
  )

  const deletePurchase = useCallback(
    (id: string): StoreResult => {
      const target = data.purchases.find((purchase) => purchase.id === id)
      if (!target) return { ok: false, error: 'La compra ya no existe.' }
      const nextData: AppData = {
        ...data,
        purchases: data.purchases.filter((purchase) => purchase.id !== id),
      }
      const stock = computeStock(
        nextData.purchases,
        nextData.productions,
      ).get(target.ingredientId)
      if (stock && stock.availableBase < -STOCK_EPSILON) {
        return {
          ok: false,
          error:
            'No puedes eliminar esta compra porque parte de su cantidad ya se usó en preparaciones registradas.',
        }
      }
      setData(nextData)
      return { ok: true }
    },
    [data],
  )

  const registerProduction = useCallback(
    (recipe: Recipe, note: string): ProductionResult => {
      const plan = planProduction(recipe, data.ingredients, data)
      if (!plan.ok) return { ok: false, error: plan.error }
      const record: ProductionRecord = {
        id: createId(),
        recipeId: recipe.id,
        recipeName: recipe.name,
        note: note.trim(),
        preparedAt: new Date().toISOString(),
        items: plan.items,
      }
      setData((prev) => ({
        ...prev,
        productions: [...prev.productions, record],
      }))
      return { ok: true, record }
    },
    [data],
  )

  const deleteProduction = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      productions: prev.productions.filter(
        (production) => production.id !== id,
      ),
    }))
  }, [])

  const replaceData = useCallback((next: AppData) => {
    setData({
      ingredients: next.ingredients,
      recipes: next.recipes,
      purchases: next.purchases,
      productions: next.productions,
    })
    setStorageWarning(null)
  }, [])

  const getIngredientUsageCount = useCallback(
    (ingredientId: string) =>
      data.recipes.filter((recipe) =>
        recipe.ingredients.some((line) => line.ingredientId === ingredientId),
      ).length,
    [data.recipes],
  )

  const account = useMemo<StoreAccount | null>(
    () =>
      cloud
        ? { email: cloud.email, signOut: cloud.signOut }
        : null,
    [cloud],
  )

  const value = useMemo<AppStoreValue>(
    () => ({
      ingredients: data.ingredients,
      recipes: data.recipes,
      purchases: data.purchases,
      productions: data.productions,
      storageWarning,
      dismissWarning,
      cloudStatus,
      cloudError,
      syncRevision,
      retryCloudSync,
      account,
      addIngredient,
      updateIngredient,
      deleteIngredient,
      saveRecipe,
      deleteRecipe,
      addPurchase,
      updatePurchase,
      deletePurchase,
      registerProduction,
      deleteProduction,
      replaceData,
      getIngredientUsageCount,
    }),
    [
      data.ingredients,
      data.recipes,
      data.purchases,
      data.productions,
      storageWarning,
      dismissWarning,
      cloudStatus,
      cloudError,
      syncRevision,
      retryCloudSync,
      account,
      addIngredient,
      updateIngredient,
      deleteIngredient,
      saveRecipe,
      deleteRecipe,
      addPurchase,
      updatePurchase,
      deletePurchase,
      registerProduction,
      deleteProduction,
      replaceData,
      getIngredientUsageCount,
    ],
  )

  return (
    <AppStoreContext.Provider value={value}>
      {children}
    </AppStoreContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAppStore(): AppStoreValue {
  const context = useContext(AppStoreContext)
  if (!context) {
    throw new Error('useAppStore debe usarse dentro de AppStoreProvider')
  }
  return context
}
