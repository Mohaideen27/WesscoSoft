import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react"
import { ApiError, apiRequest } from "@/lib/api"
import type {
  AppDatabase,
  ExpenseRecord,
  ExpenseType,
  ManufacturedProductDefinition,
  ManufacturingRecord,
  NextPurchaseInterval,
  PurchaseRecord,
  RawMaterialLine,
  RawProduct,
  WeightUnit,
} from "@/types/asm"

export interface PurchaseInput {
  date: string
  productId: string
  quantity: number
  unit: WeightUnit
  overallPrice: number
  nextPurchaseAfter: NextPurchaseInterval
}

export interface PurchaseSaveResult {
  savedPurchase: PurchaseRecord
  impactedProducts: {
    id: string
    name: string
    previousCostPerKg: number
    newCostPerKg: number
  }[]
}

interface PurchaseApiResponse extends PurchaseSaveResult {
  purchases: PurchaseRecord[]
  manufacturedProducts: ManufacturedProductDefinition[]
}

export interface ManufacturingBatchInput {
  date: string
  manufacturedProductId: string
  quantityUsed: number
  quantityUsedUnit: WeightUnit
  quantityManufactured: number
  quantityManufacturedUnit: WeightUnit
  sellingPricePerKg: number
  nextManufactureAfterDays: number
}

export interface ExpenseInput {
  date: string
  expenseTypeId: string
  spend: number
}

const EMPTY_DB: AppDatabase = {
  version: 1,
  rawProducts: [],
  expenseTypes: [],
  purchases: [],
  manufacturedProducts: [],
  manufacturingRecords: [],
  expenses: [],
}

interface AppDatabaseContextValue {
  db: AppDatabase
  loading: boolean
  error: string | null
  reload: () => Promise<void>
  rawProductMap: Map<string, string>
  expenseTypeMap: Map<string, string>
  manufacturedProductMap: Map<string, ManufacturedProductDefinition>
  addRawProduct: (name: string) => Promise<void>
  renameRawProduct: (id: string, name: string) => Promise<void>
  removeRawProduct: (id: string) => Promise<void>
  addPurchase: (input: PurchaseInput) => Promise<PurchaseSaveResult>
  saveManufacturedProduct: (input: {
    id?: string
    name: string
    materials: RawMaterialLine[]
  }) => Promise<ManufacturedProductDefinition>
  deleteManufacturedProduct: (id: string) => Promise<void>
  addManufacturingRecord: (
    input: ManufacturingBatchInput,
  ) => Promise<ManufacturingRecord>
  addExpenseType: (name: string) => Promise<void>
  renameExpenseType: (id: string, name: string) => Promise<void>
  removeExpenseType: (id: string) => Promise<void>
  addExpense: (input: ExpenseInput) => Promise<ExpenseRecord>
  resetToSampleData: () => Promise<void>
}

const AppDatabaseContext = createContext<AppDatabaseContextValue | null>(null)

export function AppDatabaseProvider({
  token,
  onUnauthorized,
  children,
}: {
  token: string
  onUnauthorized: () => void
  children: React.ReactNode
}) {
  const [db, setDb] = useState<AppDatabase>(EMPTY_DB)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const handleApiError = useCallback(
    (err: unknown): never => {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized()
      }
      throw err
    },
    [onUnauthorized],
  )

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await apiRequest<AppDatabase>("/api/bootstrap/", { token })
      setDb(data)
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized()
        return
      }
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load data from Django REST backend.",
      )
    } finally {
      setLoading(false)
    }
  }, [token, onUnauthorized])

  useEffect(() => {
    let active = true
    apiRequest<AppDatabase>("/api/bootstrap/", { token })
      .then((data) => {
        if (!active) return
        setDb(data)
        setError(null)
      })
      .catch((err) => {
        if (!active) return
        if (err instanceof ApiError && err.status === 401) {
          onUnauthorized()
          return
        }
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load data from Django REST backend.",
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [token, onUnauthorized])

  const rawProductMap = useMemo(
    () => new Map(db.rawProducts.map((p) => [p.id, p.name])),
    [db.rawProducts],
  )

  const expenseTypeMap = useMemo(
    () => new Map(db.expenseTypes.map((e) => [e.id, e.name])),
    [db.expenseTypes],
  )

  const manufacturedProductMap = useMemo(
    () => new Map(db.manufacturedProducts.map((m) => [m.id, m])),
    [db.manufacturedProducts],
  )

  const addRawProduct = useCallback(
    async (name: string) => {
      const trimmed = name.trim()
      if (!trimmed) return
      try {
        const created = await apiRequest<RawProduct>("/api/raw-products/", {
          method: "POST",
          token,
          body: { name: trimmed },
        })
        setDb((prev) => ({
          ...prev,
          rawProducts: [...prev.rawProducts, created],
        }))
      } catch (err) {
        handleApiError(err)
      }
    },
    [token, handleApiError],
  )

  const renameRawProduct = useCallback(
    async (id: string, name: string) => {
      const trimmed = name.trim()
      if (!trimmed) return
      try {
        await apiRequest<RawProduct>(`/api/raw-products/${id}/`, {
          method: "PATCH",
          token,
          body: { name: trimmed },
        })
        const refreshed = await apiRequest<AppDatabase>("/api/bootstrap/", {
          token,
        })
        setDb(refreshed)
      } catch (err) {
        handleApiError(err)
      }
    },
    [token, handleApiError],
  )

  const removeRawProduct = useCallback(
    async (id: string) => {
      try {
        await apiRequest<void>(`/api/raw-products/${id}/`, {
          method: "DELETE",
          token,
        })
        setDb((prev) => ({
          ...prev,
          rawProducts: prev.rawProducts.filter((p) => p.id !== id),
        }))
      } catch (err) {
        handleApiError(err)
      }
    },
    [token, handleApiError],
  )

  const addPurchase = useCallback(
    async (input: PurchaseInput): Promise<PurchaseSaveResult> => {
      try {
        const res = await apiRequest<PurchaseApiResponse>("/api/purchases/", {
          method: "POST",
          token,
          body: input,
        })
        setDb((prev) => ({
          ...prev,
          purchases: res.purchases,
          manufacturedProducts: res.manufacturedProducts,
        }))
        return {
          savedPurchase: res.savedPurchase,
          impactedProducts: res.impactedProducts,
        }
      } catch (err) {
        return handleApiError(err)
      }
    },
    [token, handleApiError],
  )

  const saveManufacturedProduct = useCallback(
    async (input: {
      id?: string
      name: string
      materials: RawMaterialLine[]
    }): Promise<ManufacturedProductDefinition> => {
      try {
        const isEdit = Boolean(input.id)
        const saved = await apiRequest<ManufacturedProductDefinition>(
          isEdit
            ? `/api/manufactured-products/${input.id}/`
            : "/api/manufactured-products/",
          {
            method: isEdit ? "PUT" : "POST",
            token,
            body: { name: input.name.trim(), materials: input.materials },
          },
        )
        setDb((prev) => {
          const exists = prev.manufacturedProducts.some(
            (p) => p.id === saved.id,
          )
          return {
            ...prev,
            manufacturedProducts: exists
              ? prev.manufacturedProducts.map((p) =>
                  p.id === saved.id ? saved : p,
                )
              : [...prev.manufacturedProducts, saved],
          }
        })
        return saved
      } catch (err) {
        return handleApiError(err)
      }
    },
    [token, handleApiError],
  )

  const deleteManufacturedProduct = useCallback(
    async (id: string) => {
      try {
        await apiRequest<void>(`/api/manufactured-products/${id}/`, {
          method: "DELETE",
          token,
        })
        setDb((prev) => ({
          ...prev,
          manufacturedProducts: prev.manufacturedProducts.filter(
            (p) => p.id !== id,
          ),
        }))
      } catch (err) {
        handleApiError(err)
      }
    },
    [token, handleApiError],
  )

  const addManufacturingRecord = useCallback(
    async (input: ManufacturingBatchInput): Promise<ManufacturingRecord> => {
      try {
        const created = await apiRequest<ManufacturingRecord>(
          "/api/manufacturing-records/",
          {
            method: "POST",
            token,
            body: input,
          },
        )
        setDb((prev) => ({
          ...prev,
          manufacturingRecords: [...prev.manufacturingRecords, created],
        }))
        return created
      } catch (err) {
        return handleApiError(err)
      }
    },
    [token, handleApiError],
  )

  const addExpenseType = useCallback(
    async (name: string) => {
      const trimmed = name.trim()
      if (!trimmed) return
      try {
        const created = await apiRequest<ExpenseType>("/api/expense-types/", {
          method: "POST",
          token,
          body: { name: trimmed },
        })
        setDb((prev) => ({
          ...prev,
          expenseTypes: [...prev.expenseTypes, created],
        }))
      } catch (err) {
        handleApiError(err)
      }
    },
    [token, handleApiError],
  )

  const renameExpenseType = useCallback(
    async (id: string, name: string) => {
      const trimmed = name.trim()
      if (!trimmed) return
      try {
        const updated = await apiRequest<ExpenseType>(
          `/api/expense-types/${id}/`,
          {
            method: "PATCH",
            token,
            body: { name: trimmed },
          },
        )
        setDb((prev) => ({
          ...prev,
          expenseTypes: prev.expenseTypes.map((e) =>
            e.id === id ? updated : e,
          ),
        }))
      } catch (err) {
        handleApiError(err)
      }
    },
    [token, handleApiError],
  )

  const removeExpenseType = useCallback(
    async (id: string) => {
      try {
        await apiRequest<void>(`/api/expense-types/${id}/`, {
          method: "DELETE",
          token,
        })
        setDb((prev) => ({
          ...prev,
          expenseTypes: prev.expenseTypes.filter((e) => e.id !== id),
        }))
      } catch (err) {
        handleApiError(err)
      }
    },
    [token, handleApiError],
  )

  const addExpense = useCallback(
    async (input: ExpenseInput): Promise<ExpenseRecord> => {
      try {
        const created = await apiRequest<ExpenseRecord>("/api/expenses/", {
          method: "POST",
          token,
          body: input,
        })
        setDb((prev) => ({
          ...prev,
          expenses: [...prev.expenses, created],
        }))
        return created
      } catch (err) {
        return handleApiError(err)
      }
    },
    [token, handleApiError],
  )

  const resetToSampleData = useCallback(async () => {
    try {
      const fresh = await apiRequest<AppDatabase>("/api/reset-sample-data/", {
        method: "POST",
        token,
      })
      setDb(fresh)
    } catch (err) {
      handleApiError(err)
    }
  }, [token, handleApiError])

  const value: AppDatabaseContextValue = {
    db,
    loading,
    error,
    reload,
    rawProductMap,
    expenseTypeMap,
    manufacturedProductMap,
    addRawProduct,
    renameRawProduct,
    removeRawProduct,
    addPurchase,
    saveManufacturedProduct,
    deleteManufacturedProduct,
    addManufacturingRecord,
    addExpenseType,
    renameExpenseType,
    removeExpenseType,
    addExpense,
    resetToSampleData,
  }

  return (
    <AppDatabaseContext.Provider value={value}>
      {children}
    </AppDatabaseContext.Provider>
  )
}

export function useAppDatabase(): AppDatabaseContextValue {
  const ctx = useContext(AppDatabaseContext)
  if (!ctx) {
    throw new Error("useAppDatabase must be used inside AppDatabaseProvider")
  }
  return ctx
}
