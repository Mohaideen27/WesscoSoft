import type {
  ExpenseRecord,
  ManufacturedProductDefinition,
  ManufacturingRecord,
  MaterialCostBreakdown,
  PurchaseRecord,
  RawProduct,
  TrendPeriodPreset,
  WeightUnit,
} from "@/types/asm"

/** Formats a Date object as YYYY-MM-DD in local time. */
export function formatLocalDate(date: Date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

/** Parses a YYYY-MM-DD string into a local midnight Date. */
export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number)
  return new Date(y, (m || 1) - 1, d || 1)
}

/** Adds (or subtracts) days from a YYYY-MM-DD date string. */
export function addDaysToDate(dateStr: string, days: number): string {
  const d = parseLocalDate(dateStr)
  d.setDate(d.getDate() + days)
  return formatLocalDate(d)
}

/** Returns integer whole days from `fromDateStr` to `toDateStr`. */
export function daysBetween(fromDateStr: string, toDateStr: string): number {
  const from = parseLocalDate(fromDateStr).getTime()
  const to = parseLocalDate(toDateStr).getTime()
  return Math.round((to - from) / (1000 * 60 * 60 * 24))
}

/** Converts KG or Gram into KG. */
export function toKg(quantity: number, unit: WeightUnit): number {
  if (!Number.isFinite(quantity)) return 0
  return unit === "Gram" ? quantity / 1000 : quantity
}

export function formatCurrency(value: number): string {
  if (!Number.isFinite(value)) return "₹0.00"
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

export function formatNumber(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return "0"
  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  }).format(value)
}

export function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return "-"
  const d = parseLocalDate(dateStr)
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
}

export function getMonthYearKey(dateStr: string): string {
  return dateStr.slice(0, 7) // YYYY-MM
}

export function formatMonthYearLabel(monthYearKey: string): string {
  const [y, m] = monthYearKey.split("-").map(Number)
  if (!y || !m) return monthYearKey
  const d = new Date(y, m - 1, 1)
  return d.toLocaleDateString("en-IN", { month: "long", year: "numeric" })
}

export function collectMonthYearOptions(dates: string[]): { value: string; label: string }[] {
  const keys = new Set<string>()
  keys.add(getMonthYearKey(formatLocalDate()))
  for (const dt of dates) {
    if (dt && dt.length >= 7) {
      keys.add(getMonthYearKey(dt))
    }
  }
  return Array.from(keys)
    .sort((a, b) => b.localeCompare(a))
    .map((key) => ({ value: key, label: formatMonthYearLabel(key) }))
}

export function getStartDateForPreset(
  preset: TrendPeriodPreset,
  todayStr: string = formatLocalDate(),
): string {
  if (preset === "30d") return addDaysToDate(todayStr, -30)
  if (preset === "60d") return addDaysToDate(todayStr, -60)
  // 6 months (~180 days)
  const d = parseLocalDate(todayStr)
  d.setMonth(d.getMonth() - 6)
  return formatLocalDate(d)
}

/** Sorts purchases chronologically ascending (oldest first). */
export function sortPurchasesAsc(purchases: PurchaseRecord[]): PurchaseRecord[] {
  return [...purchases].sort((a, b) => {
    const cmp = a.date.localeCompare(b.date)
    return cmp !== 0 ? cmp : a.createdAt.localeCompare(b.createdAt)
  })
}

/** Recomputes rateHikeAmount and rateHikePercent for every purchase based on previous purchase of the same product. */
export function recomputePurchaseRateHikes(purchases: PurchaseRecord[]): PurchaseRecord[] {
  const sorted = sortPurchasesAsc(purchases)
  const lastPriceByProduct = new Map<string, number>()

  return sorted.map((p) => {
    const prevPrice = lastPriceByProduct.get(p.productId)
    const rateHikeAmount = prevPrice !== undefined ? p.pricePerKg - prevPrice : null
    const rateHikePercent =
      prevPrice !== undefined && prevPrice > 0
        ? ((p.pricePerKg - prevPrice) / prevPrice) * 100
        : null
    lastPriceByProduct.set(p.productId, p.pricePerKg)
    return {
      ...p,
      rateHikeAmount,
      rateHikePercent,
    }
  })
}

/** Finds the latest purchase for a specific raw product (optionally filtered by maxDate). */
export function getLatestPurchaseForProduct(
  purchases: PurchaseRecord[],
  productId: string,
  maxDate?: string,
): PurchaseRecord | null {
  const matching = sortPurchasesAsc(
    purchases.filter(
      (p) => p.productId === productId && (!maxDate || p.date <= maxDate),
    ),
  )
  return matching.length > 0 ? matching[matching.length - 1] : null
}

/** Returns latest purchase price per KG for a raw product, or 0 if never purchased. */
export function getLastPurchasePricePerKg(
  purchases: PurchaseRecord[],
  productId: string,
): number {
  return getLatestPurchaseForProduct(purchases, productId)?.pricePerKg ?? 0
}

/**
 * Recalculates ingredient breakdown, overall cost price, usable overall quantity (KG),
 * cost per KG, and roasted status for a manufactured product definition.
 */
export function calculateManufacturedProductMetrics(
  product: ManufacturedProductDefinition,
  rawProducts: RawProduct[],
  purchases: PurchaseRecord[],
): ManufacturedProductDefinition {
  const rawMap = new Map(rawProducts.map((r) => [r.id, r.name]))

  const breakdown: MaterialCostBreakdown[] = product.materials.map((line) => {
    const inputQuantityKg = toKg(line.quantityUsed, line.unit)
    const wastage = line.dried ? Math.min(Math.max(line.wastagePercent || 0, 0), 99.9) : 0
    const usableQuantityKg = inputQuantityKg * (1 - wastage / 100)
    const lastPrice = getLastPurchasePricePerKg(purchases, line.rawProductId)

    // Base cost for the raw input quantity; shrinkage reduces usableQuantityKg,
    // which increases effective cost per KG in the overall product calculation.
    const ingredientCost = inputQuantityKg * lastPrice
    const roastingCost = line.roasted ? inputQuantityKg * (line.roastedPricePerKg || 0) : 0
    const millingCost = line.millingCost || 0
    const totalLineCost = ingredientCost + roastingCost + millingCost

    return {
      lineId: line.id,
      rawProductId: line.rawProductId,
      rawProductName: rawMap.get(line.rawProductId) ?? "Unknown Material",
      inputQuantity: line.quantityUsed,
      unit: line.unit,
      inputQuantityKg,
      usableQuantityKg,
      lastPurchasePricePerKg: lastPrice,
      ingredientCost,
      roastingCost,
      millingCost,
      totalLineCost,
      roasted: line.roasted,
      dried: line.dried,
      wastagePercent: wastage,
    }
  })

  const overallCostPrice = breakdown.reduce((sum, b) => sum + b.totalLineCost, 0)
  const overallQuantityKg = breakdown.reduce((sum, b) => sum + b.usableQuantityKg, 0)
  const costPerKg = overallQuantityKg > 0 ? overallCostPrice / overallQuantityKg : 0
  const isRoasted = product.materials.some((m) => m.roasted)

  return {
    ...product,
    overallCostPrice,
    overallQuantityKg,
    costPerKg,
    isRoasted,
    materialBreakdown: breakdown,
    updatedAt: new Date().toISOString(),
  }
}

export function recalculateAllManufacturedProducts(
  products: ManufacturedProductDefinition[],
  rawProducts: RawProduct[],
  purchases: PurchaseRecord[],
): ManufacturedProductDefinition[] {
  return products.map((p) => calculateManufacturedProductMetrics(p, rawProducts, purchases))
}

/** Sorts manufacturing batches chronologically ascending. */
export function sortManufacturingAsc(records: ManufacturingRecord[]): ManufacturingRecord[] {
  return [...records].sort((a, b) => {
    const cmp = a.date.localeCompare(b.date)
    return cmp !== 0 ? cmp : a.createdAt.localeCompare(b.createdAt)
  })
}

export function getPreviousBatchForProduct(
  records: ManufacturingRecord[],
  manufacturedProductId: string,
): ManufacturingRecord | null {
  const sorted = sortManufacturingAsc(
    records.filter((r) => r.manufacturedProductId === manufacturedProductId),
  )
  return sorted.length > 0 ? sorted[sorted.length - 1] : null
}

/** Sorts expense records chronologically ascending. */
export function sortExpensesAsc(records: ExpenseRecord[]): ExpenseRecord[] {
  return [...records].sort((a, b) => {
    const cmp = a.date.localeCompare(b.date)
    return cmp !== 0 ? cmp : a.createdAt.localeCompare(b.createdAt)
  })
}

export function calcStats(values: number[]): { avg: number; min: number; max: number } {
  if (values.length === 0) return { avg: 0, min: 0, max: 0 }
  const sum = values.reduce((acc, v) => acc + v, 0)
  return {
    avg: sum / values.length,
    min: Math.min(...values),
    max: Math.max(...values),
  }
}
