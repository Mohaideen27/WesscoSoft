export type PageId =
  | "dashboard"
  | "price-list"
  | "manufacture-product-list"
  | "expense-list"
  | "purchase"
  | "manufactured-product"
  | "expense"
  | "manufacture-product-detail"
  | "summary-download"
  | "logout"

export type DashboardType =
  | "product"
  | "manufacture-product"
  | "expense"

export type WeightUnit = "KG" | "Gram"

export type NextPurchaseInterval = "7" | "14" | "28" | "never"

export type TrendPeriodPreset = "30d" | "60d" | "6m"

export interface RawProduct {
  id: string
  name: string
}

export interface ExpenseType {
  id: string
  name: string
}

export interface PurchaseRecord {
  id: string
  date: string // YYYY-MM-DD
  productId: string
  quantity: number
  unit: WeightUnit
  quantityKg: number
  overallPrice: number
  pricePerKg: number
  nextPurchaseAfter: NextPurchaseInterval
  rateHikeAmount: number | null
  rateHikePercent: number | null
  createdAt: string
}

export interface RawMaterialLine {
  id: string
  rawProductId: string
  quantityUsed: number
  unit: WeightUnit
  roasted: boolean
  roastedPricePerKg: number
  millingCost: number
  dried: boolean
  wastagePercent: number
}

export interface MaterialCostBreakdown {
  lineId: string
  rawProductId: string
  rawProductName: string
  inputQuantity: number
  unit: WeightUnit
  inputQuantityKg: number
  usableQuantityKg: number
  lastPurchasePricePerKg: number
  ingredientCost: number
  roastingCost: number
  millingCost: number
  totalLineCost: number
  roasted: boolean
  dried: boolean
  wastagePercent: number
}

export interface ManufacturedProductDefinition {
  id: string
  name: string
  materials: RawMaterialLine[]
  overallCostPrice: number
  overallQuantityKg: number
  costPerKg: number
  isRoasted: boolean
  materialBreakdown: MaterialCostBreakdown[]
  updatedAt: string
}

export interface ManufacturingRecord {
  id: string
  date: string // YYYY-MM-DD
  manufacturedProductId: string
  quantityUsed: number
  quantityUsedUnit: WeightUnit
  quantityUsedKg: number
  quantityManufactured: number
  quantityManufacturedUnit: WeightUnit
  quantityManufacturedKg: number
  sellingPricePerKg: number
  nextManufactureAfterDays: number
  overallCostPrice: number
  overallCostPerKg: number
  rateHikeFromPreviousOverallCost: number | null
  profitPercentage: number
  createdAt: string
}

export interface ExpenseRecord {
  id: string
  date: string // YYYY-MM-DD
  expenseTypeId: string
  spend: number
  createdAt: string
}

export interface AppDatabase {
  version: number
  rawProducts: RawProduct[]
  expenseTypes: ExpenseType[]
  purchases: PurchaseRecord[]
  manufacturedProducts: ManufacturedProductDefinition[]
  manufacturingRecords: ManufacturingRecord[]
  expenses: ExpenseRecord[]
}
