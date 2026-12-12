import { useMemo, useState } from "react"
import { AlertTriangle, TrendingDown, TrendingUp } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { CollapsibleSection } from "@/components/shared/CollapsibleSection"
import { FormSelect } from "@/components/shared/FormSelect"
import { TrendLineChart } from "@/components/shared/TrendLineChart"
import { useAppDatabase } from "@/context/AppDatabaseContext"
import {
  addDaysToDate,
  calcStats,
  collectMonthYearOptions,
  daysBetween,
  formatCurrency,
  formatDisplayDate,
  formatLocalDate,
  formatNumber,
  getLatestPurchaseForProduct,
  getMonthYearKey,
  getStartDateForPreset,
  sortExpensesAsc,
  sortManufacturingAsc,
  sortPurchasesAsc,
} from "@/lib/calculations"
import type { DashboardType, TrendPeriodPreset } from "@/types/asm"

const DASHBOARD_TYPE_OPTIONS = [
  { value: "product", label: "Product Dashboard (Raw Products)" },
  { value: "manufacture-product", label: "Manufacture Product Dashboard" },
  { value: "expense", label: "Expense Dashboard" },
]

const PRESET_PERIOD_OPTIONS = [
  { value: "30d", label: "Last 30 days" },
  { value: "60d", label: "Last 60 days" },
  { value: "6m", label: "Last 6 months" },
]

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border bg-muted/25 p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 text-lg font-semibold">{value}</div>
    </div>
  )
}

export function DashboardPage() {
  const { db, rawProductMap, expenseTypeMap, manufacturedProductMap } =
    useAppDatabase()

  const [dashboardType, setDashboardType] = useState<DashboardType>(
    "manufacture-product",
  )

  // Product Dashboard state
  const [rawTrendProductId, setRawTrendProductId] = useState(
    () => db.rawProducts[0]?.id ?? "",
  )
  const [rawTrendPeriod, setRawTrendPeriod] = useState("30d")
  const [rawSummaryProductId, setRawSummaryProductId] = useState("overall")

  // Manufacture Product Dashboard state
  const [mfgTrendProductId, setMfgTrendProductId] = useState(
    () => db.manufacturedProducts[0]?.id ?? "",
  )
  const [mfgTrendPeriod, setMfgTrendPeriod] = useState<TrendPeriodPreset>("30d")
  const [mfgSummaryProductId, setMfgSummaryProductId] = useState("overall")
  const [mfgSummaryPeriod, setMfgSummaryPeriod] =
    useState<TrendPeriodPreset>("30d")

  // Expense Dashboard state
  const [expTrendTypeId, setExpTrendTypeId] = useState("overall")
  const [expTrendPeriod, setExpTrendPeriod] = useState<TrendPeriodPreset>("30d")
  const [expSummaryTypeId, setExpSummaryTypeId] = useState("overall")
  const [expSummaryPeriod, setExpSummaryPeriod] =
    useState<TrendPeriodPreset>("30d")

  const todayStr = formatLocalDate()
  const thirtyDaysAgo = addDaysToDate(todayStr, -30)

  // Effective IDs in case products were deleted/added
  const effectiveRawTrendId = rawProductMap.has(rawTrendProductId)
    ? rawTrendProductId
    : (db.rawProducts[0]?.id ?? "")
  const effectiveMfgTrendId = manufacturedProductMap.has(mfgTrendProductId)
    ? mfgTrendProductId
    : (db.manufacturedProducts[0]?.id ?? "")

  // ---------------------------------------------------------------------------
  // 1. PRODUCT DASHBOARD COMPUTATIONS
  // ---------------------------------------------------------------------------
  const rawMonthPeriodOptions = useMemo(() => {
    const months = collectMonthYearOptions(db.purchases.map((p) => p.date))
    return [{ value: "30d", label: "Last 30 days" }, ...months]
  }, [db.purchases])

  const rawPerformers = useMemo(() => {
    const totals = new Map<string, number>()
    for (const p of db.purchases) {
      if (p.date >= thirtyDaysAgo && p.date <= todayStr) {
        totals.set(p.productId, (totals.get(p.productId) ?? 0) + p.quantityKg)
      }
    }
    const list = Array.from(totals.entries())
      .map(([productId, totalKg]) => ({
        productId,
        name: rawProductMap.get(productId) ?? "Removed Product",
        totalKg,
      }))
      .sort((a, b) => b.totalKg - a.totalKg)

    const top3 = list.slice(0, 3)
    const bottom3 = [...list].sort((a, b) => a.totalKg - b.totalKg).slice(0, 3)
    return { top3, bottom3 }
  }, [db.purchases, thirtyDaysAgo, todayStr, rawProductMap])

  const overdueRawProducts = useMemo(() => {
    const overdue: {
      productId: string
      name: string
      daysSince: number
      intervalDays: number
      lastDate: string
    }[] = []

    for (const raw of db.rawProducts) {
      const latest = getLatestPurchaseForProduct(db.purchases, raw.id)
      if (!latest || latest.nextPurchaseAfter === "never") continue
      const intervalDays = Number(latest.nextPurchaseAfter)
      const dueDate = addDaysToDate(latest.date, intervalDays)
      if (todayStr > dueDate) {
        overdue.push({
          productId: raw.id,
          name: raw.name,
          daysSince: daysBetween(latest.date, todayStr),
          intervalDays,
          lastDate: latest.date,
        })
      }
    }
    return overdue.sort((a, b) => b.daysSince - a.daysSince)
  }, [db.rawProducts, db.purchases, todayStr])

  const rawPriceTrendData = useMemo(() => {
    if (!effectiveRawTrendId) return { points: [], stats: calcStats([]) }
    const filtered = sortPurchasesAsc(
      db.purchases.filter((p) => {
        if (p.productId !== effectiveRawTrendId) return false
        if (rawTrendPeriod === "30d") {
          return p.date >= thirtyDaysAgo && p.date <= todayStr
        }
        return getMonthYearKey(p.date) === rawTrendPeriod
      }),
    )
    const points = filtered.map((p) => ({
      date: p.date,
      value: p.pricePerKg,
      label: `${formatNumber(p.quantityKg)} KG`,
    }))
    return {
      points,
      stats: calcStats(points.map((pt) => pt.value)),
    }
  }, [
    db.purchases,
    effectiveRawTrendId,
    rawTrendPeriod,
    thirtyDaysAgo,
    todayStr,
  ])

  const rawPurchaseSummary = useMemo(() => {
    const totalValue = db.purchases
      .filter((p) => {
        const inRange = p.date >= thirtyDaysAgo && p.date <= todayStr
        const matchesProduct =
          rawSummaryProductId === "overall" ||
          p.productId === rawSummaryProductId
        return inRange && matchesProduct
      })
      .reduce((sum, p) => sum + p.overallPrice, 0)
    return totalValue
  }, [db.purchases, thirtyDaysAgo, todayStr, rawSummaryProductId])

  // ---------------------------------------------------------------------------
  // 2. MANUFACTURE PRODUCT DASHBOARD COMPUTATIONS
  // ---------------------------------------------------------------------------
  const mfgPerformers = useMemo(() => {
    const totals = new Map<string, number>()
    for (const r of db.manufacturingRecords) {
      if (r.date >= thirtyDaysAgo && r.date <= todayStr) {
        totals.set(
          r.manufacturedProductId,
          (totals.get(r.manufacturedProductId) ?? 0) + r.quantityManufacturedKg,
        )
      }
    }
    const list = Array.from(totals.entries())
      .map(([id, totalKg]) => ({
        id,
        name: manufacturedProductMap.get(id)?.name ?? "Removed Product",
        totalKg,
      }))
      .sort((a, b) => b.totalKg - a.totalKg)

    const top3 = list.slice(0, 3)
    const bottom3 = [...list].sort((a, b) => a.totalKg - b.totalKg).slice(0, 3)
    return { top3, bottom3 }
  }, [db.manufacturingRecords, thirtyDaysAgo, todayStr, manufacturedProductMap])

  const longStockMfgProducts = useMemo(() => {
    const latestByProduct = new Map<string, (typeof db.manufacturingRecords)[number]>()
    for (const r of sortManufacturingAsc(db.manufacturingRecords)) {
      latestByProduct.set(r.manufacturedProductId, r)
    }

    const overdue: {
      id: string
      name: string
      daysSince: number
      intervalDays: number
      lastDate: string
    }[] = []

    for (const prod of db.manufacturedProducts) {
      const latest = latestByProduct.get(prod.id)
      if (!latest) continue
      const dueDate = addDaysToDate(latest.date, latest.nextManufactureAfterDays)
      if (todayStr > dueDate) {
        overdue.push({
          id: prod.id,
          name: prod.name,
          daysSince: daysBetween(latest.date, todayStr),
          intervalDays: latest.nextManufactureAfterDays,
          lastDate: latest.date,
        })
      }
    }
    return overdue.sort((a, b) => b.daysSince - a.daysSince)
  }, [db.manufacturedProducts, db.manufacturingRecords, todayStr])

  const mfgTrendData = useMemo(() => {
    if (!effectiveMfgTrendId) return { points: [], stats: calcStats([]) }
    const startDate = getStartDateForPreset(mfgTrendPeriod, todayStr)
    const filtered = sortManufacturingAsc(
      db.manufacturingRecords.filter(
        (r) =>
          r.manufacturedProductId === effectiveMfgTrendId &&
          r.date >= startDate &&
          r.date <= todayStr,
      ),
    )
    const points = filtered.map((r) => ({
      date: r.date,
      value: r.quantityManufacturedKg,
      label: formatCurrency(r.overallCostPrice),
    }))
    return {
      points,
      stats: calcStats(points.map((pt) => pt.value)),
    }
  }, [db.manufacturingRecords, effectiveMfgTrendId, mfgTrendPeriod, todayStr])

  const mfgSummary = useMemo(() => {
    const startDate = getStartDateForPreset(mfgSummaryPeriod, todayStr)
    const matching = db.manufacturingRecords.filter((r) => {
      const inRange = r.date >= startDate && r.date <= todayStr
      const matchesProduct =
        mfgSummaryProductId === "overall" ||
        r.manufacturedProductId === mfgSummaryProductId
      return inRange && matchesProduct
    })
    return {
      totalQuantityKg: matching.reduce(
        (sum, r) => sum + r.quantityManufacturedKg,
        0,
      ),
      totalCostPrice: matching.reduce((sum, r) => sum + r.overallCostPrice, 0),
    }
  }, [db.manufacturingRecords, mfgSummaryPeriod, mfgSummaryProductId, todayStr])

  // ---------------------------------------------------------------------------
  // 3. EXPENSE DASHBOARD COMPUTATIONS
  // ---------------------------------------------------------------------------
  const topExpenses = useMemo(() => {
    const totals = new Map<string, number>()
    for (const e of db.expenses) {
      if (e.date >= thirtyDaysAgo && e.date <= todayStr) {
        totals.set(e.expenseTypeId, (totals.get(e.expenseTypeId) ?? 0) + e.spend)
      }
    }
    return Array.from(totals.entries())
      .map(([id, totalSpend]) => ({
        id,
        name: expenseTypeMap.get(id) ?? "Removed Expense",
        totalSpend,
      }))
      .sort((a, b) => b.totalSpend - a.totalSpend)
      .slice(0, 3)
  }, [db.expenses, thirtyDaysAgo, todayStr, expenseTypeMap])

  const expTrendData = useMemo(() => {
    const startDate = getStartDateForPreset(expTrendPeriod, todayStr)
    const filtered = sortExpensesAsc(
      db.expenses.filter((e) => {
        const inRange = e.date >= startDate && e.date <= todayStr
        const matchesType =
          expTrendTypeId === "overall" || e.expenseTypeId === expTrendTypeId
        return inRange && matchesType
      }),
    )

    // Group by date when showing overall expense so each date has one aggregated point
    const points =
      expTrendTypeId === "overall"
        ? Array.from(
            filtered
              .reduce((map, e) => {
                map.set(e.date, (map.get(e.date) ?? 0) + e.spend)
                return map
              }, new Map<string, number>())
              .entries(),
          )
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([date, value]) => ({ date, value }))
        : filtered.map((e) => ({
            date: e.date,
            value: e.spend,
          }))

    return {
      points,
      stats: calcStats(points.map((pt) => pt.value)),
    }
  }, [db.expenses, expTrendPeriod, expTrendTypeId, todayStr])

  const expSummaryTotal = useMemo(() => {
    const startDate = getStartDateForPreset(expSummaryPeriod, todayStr)
    return db.expenses
      .filter((e) => {
        const inRange = e.date >= startDate && e.date <= todayStr
        const matchesType =
          expSummaryTypeId === "overall" || e.expenseTypeId === expSummaryTypeId
        return inRange && matchesType
      })
      .reduce((sum, e) => sum + e.spend, 0)
  }, [db.expenses, expSummaryPeriod, expSummaryTypeId, todayStr])

  return (
    <div className="space-y-6">
      {/* Top-Level Dashboard Type Switcher */}
      <Card>
        <CardContent className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-sm font-medium">Dashboard Mode</div>
            <p className="text-xs text-muted-foreground">
              Switch between raw material purchases, manufactured products, and operational expenses.
            </p>
          </div>
          <div className="w-full sm:w-80">
            <FormSelect
              value={dashboardType}
              onValueChange={(v) => setDashboardType(v as DashboardType)}
              options={DASHBOARD_TYPE_OPTIONS}
            />
          </div>
        </CardContent>
      </Card>

      {/* =================================================================== */}
      {/* MODE 1: PRODUCT DASHBOARD (RAW PRODUCTS)                            */}
      {/* =================================================================== */}
      {dashboardType === "product" && (
        <div className="space-y-5">
          <CollapsibleSection
            title="Top & Bottom Performers"
            subtitle="Top 3 and bottom 3 raw products by total quantity purchased (last 30 days)"
          >
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2 rounded-lg border p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                  <TrendingUp className="size-4" />
                  Top 3 Raw Products
                </div>
                {rawPerformers.top3.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No purchases in last 30 days.</p>
                ) : (
                  <div className="space-y-2">
                    {rawPerformers.top3.map((item, idx) => (
                      <div
                        key={item.productId}
                        className="flex items-center justify-between rounded-md bg-muted/30 px-3 py-2 text-sm"
                      >
                        <span>
                          {idx + 1}. {item.name}
                        </span>
                        <span className="font-semibold">
                          {formatNumber(item.totalKg)} KG
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2 rounded-lg border p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-amber-700">
                  <TrendingDown className="size-4" />
                  Bottom 3 Raw Products
                </div>
                {rawPerformers.bottom3.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No purchases in last 30 days.</p>
                ) : (
                  <div className="space-y-2">
                    {rawPerformers.bottom3.map((item, idx) => (
                      <div
                        key={item.productId}
                        className="flex items-center justify-between rounded-md bg-muted/30 px-3 py-2 text-sm"
                      >
                        <span>
                          {idx + 1}. {item.name}
                        </span>
                        <span className="font-semibold">
                          {formatNumber(item.totalKg)} KG
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </CollapsibleSection>

          <CollapsibleSection
            title="Products Not Purchased (Overdue)"
            subtitle="Raw products past their scheduled next-purchase interval"
            headerBadge={
              <Badge variant={overdueRawProducts.length > 0 ? "destructive" : "secondary"}>
                {overdueRawProducts.length} due
              </Badge>
            }
          >
            {overdueRawProducts.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                All raw products are within their scheduled purchase intervals.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {overdueRawProducts.map((item) => (
                  <div
                    key={item.productId}
                    className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 dark:border-amber-900 dark:bg-amber-950/30"
                  >
                    <div>
                      <div className="flex items-center gap-1.5 text-sm font-medium">
                        <AlertTriangle className="size-4 text-amber-600" />
                        {item.name}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Last: {formatDisplayDate(item.lastDate)} (every {item.intervalDays}d)
                      </div>
                    </div>
                    <Badge variant="destructive">{item.daysSince} days ago</Badge>
                  </div>
                ))}
              </div>
            )}
          </CollapsibleSection>

          <CollapsibleSection
            title="Product Price Trends"
            subtitle="Purchase price per KG over the selected period"
          >
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 lg:max-w-xl">
                <div className="space-y-1.5">
                  <Label>Raw Product</Label>
                  <FormSelect
                    value={effectiveRawTrendId}
                    onValueChange={setRawTrendProductId}
                    options={db.rawProducts.map((r) => ({
                      value: r.id,
                      label: r.name,
                    }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Period</Label>
                  <FormSelect
                    value={rawTrendPeriod}
                    onValueChange={setRawTrendPeriod}
                    options={rawMonthPeriodOptions}
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <StatTile
                  label="Average Price / KG"
                  value={formatCurrency(rawPriceTrendData.stats.avg)}
                />
                <StatTile
                  label="Lowest Price / KG"
                  value={formatCurrency(rawPriceTrendData.stats.min)}
                />
                <StatTile
                  label="Highest Price / KG"
                  value={formatCurrency(rawPriceTrendData.stats.max)}
                />
              </div>

              <TrendLineChart
                points={rawPriceTrendData.points}
                valueFormatter={(v) => `₹${v.toFixed(0)}`}
                yAxisLabel="Price per KG (₹)"
              />
            </div>
          </CollapsibleSection>

          <CollapsibleSection
            title="Quantity Purchased Summary"
            subtitle="Total purchase value in the last 30 days"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="w-full space-y-1.5 sm:max-w-xs">
                <Label>Raw Product Scope</Label>
                <FormSelect
                  value={rawSummaryProductId}
                  onValueChange={setRawSummaryProductId}
                  options={[
                    { value: "overall", label: "Overall" },
                    ...db.rawProducts.map((r) => ({ value: r.id, label: r.name })),
                  ]}
                />
              </div>
              <div className="rounded-xl border bg-emerald-50/70 px-5 py-3 dark:bg-emerald-950/30">
                <div className="text-xs text-muted-foreground">
                  Total Purchase Value (Last 30 Days)
                </div>
                <div className="text-2xl font-bold text-emerald-800 dark:text-emerald-300">
                  {formatCurrency(rawPurchaseSummary)}
                </div>
              </div>
            </div>
          </CollapsibleSection>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODE 2: MANUFACTURE PRODUCT DASHBOARD (DEFAULT)                     */}
      {/* =================================================================== */}
      {dashboardType === "manufacture-product" && (
        <div className="space-y-5">
          <CollapsibleSection
            title="Top & Bottom Manufactured Products"
            subtitle="Top 3 and bottom 3 manufactured products by quantity produced (last 30 days)"
          >
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2 rounded-lg border p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                  <TrendingUp className="size-4" />
                  Top 3 Manufactured Products
                </div>
                {mfgPerformers.top3.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No batches manufactured in last 30 days.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {mfgPerformers.top3.map((item, idx) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between rounded-md bg-muted/30 px-3 py-2 text-sm"
                      >
                        <span>
                          {idx + 1}. {item.name}
                        </span>
                        <span className="font-semibold">
                          {formatNumber(item.totalKg)} KG
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2 rounded-lg border p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-amber-700">
                  <TrendingDown className="size-4" />
                  Bottom 3 Manufactured Products
                </div>
                {mfgPerformers.bottom3.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No batches manufactured in last 30 days.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {mfgPerformers.bottom3.map((item, idx) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between rounded-md bg-muted/30 px-3 py-2 text-sm"
                      >
                        <span>
                          {idx + 1}. {item.name}
                        </span>
                        <span className="font-semibold">
                          {formatNumber(item.totalKg)} KG
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </CollapsibleSection>

          <CollapsibleSection
            title="Manufactured Product in Long Stock"
            subtitle="Products beyond their scheduled next-manufacture window"
            headerBadge={
              <Badge variant={longStockMfgProducts.length > 0 ? "destructive" : "secondary"}>
                {longStockMfgProducts.length} overdue
              </Badge>
            }
          >
            {longStockMfgProducts.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                All manufactured products are within their target manufacture intervals.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {longStockMfgProducts.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 dark:border-amber-900 dark:bg-amber-950/30"
                  >
                    <div>
                      <div className="flex items-center gap-1.5 text-sm font-medium">
                        <AlertTriangle className="size-4 text-amber-600" />
                        {item.name}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Last: {formatDisplayDate(item.lastDate)} (every {item.intervalDays}d)
                      </div>
                    </div>
                    <Badge variant="destructive">{item.daysSince} days ago</Badge>
                  </div>
                ))}
              </div>
            )}
          </CollapsibleSection>

          <CollapsibleSection
            title="Quantity Manufactured Trends"
            subtitle="Batch quantity manufactured over the selected period"
          >
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 lg:max-w-xl">
                <div className="space-y-1.5">
                  <Label>Manufactured Product</Label>
                  <FormSelect
                    value={effectiveMfgTrendId}
                    onValueChange={setMfgTrendProductId}
                    options={db.manufacturedProducts.map((p) => ({
                      value: p.id,
                      label: p.name,
                    }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Period</Label>
                  <FormSelect
                    value={mfgTrendPeriod}
                    onValueChange={(v) => setMfgTrendPeriod(v as TrendPeriodPreset)}
                    options={PRESET_PERIOD_OPTIONS}
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <StatTile
                  label="Average Manufactured"
                  value={`${formatNumber(mfgTrendData.stats.avg)} KG`}
                />
                <StatTile
                  label="Lowest Manufactured"
                  value={`${formatNumber(mfgTrendData.stats.min)} KG`}
                />
                <StatTile
                  label="Highest Manufactured"
                  value={`${formatNumber(mfgTrendData.stats.max)} KG`}
                />
              </div>

              <TrendLineChart
                points={mfgTrendData.points}
                valueFormatter={(v) => `${formatNumber(v, 1)} KG`}
                yAxisLabel="Quantity Manufactured (KG)"
              />
            </div>
          </CollapsibleSection>

          <CollapsibleSection
            title="Quantity Produced Summary"
            subtitle="Total quantity produced and total cost price in the selected period"
          >
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 lg:max-w-xl">
                <div className="space-y-1.5">
                  <Label>Manufactured Product</Label>
                  <FormSelect
                    value={mfgSummaryProductId}
                    onValueChange={setMfgSummaryProductId}
                    options={[
                      { value: "overall", label: "Overall" },
                      ...db.manufacturedProducts.map((p) => ({
                        value: p.id,
                        label: p.name,
                      })),
                    ]}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Period</Label>
                  <FormSelect
                    value={mfgSummaryPeriod}
                    onValueChange={(v) =>
                      setMfgSummaryPeriod(v as TrendPeriodPreset)
                    }
                    options={PRESET_PERIOD_OPTIONS}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:max-w-xl">
                <div className="rounded-xl border bg-emerald-50/70 px-5 py-3 dark:bg-emerald-950/30">
                  <div className="text-xs text-muted-foreground">Total Quantity Produced</div>
                  <div className="text-2xl font-bold text-emerald-800 dark:text-emerald-300">
                    {formatNumber(mfgSummary.totalQuantityKg)} KG
                  </div>
                </div>
                <div className="rounded-xl border bg-muted/30 px-5 py-3">
                  <div className="text-xs text-muted-foreground">Total Cost Price</div>
                  <div className="text-2xl font-bold">
                    {formatCurrency(mfgSummary.totalCostPrice)}
                  </div>
                </div>
              </div>
            </div>
          </CollapsibleSection>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODE 3: EXPENSE DASHBOARD                                           */}
      {/* =================================================================== */}
      {dashboardType === "expense" && (
        <div className="space-y-5">
          <CollapsibleSection
            title="Top Expenses"
            subtitle="3 highest expense types based on total spend in the last 30 days"
          >
            {topExpenses.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No expenses recorded in the last 30 days.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-3">
                {topExpenses.map((item, idx) => (
                  <div
                    key={item.id}
                    className="rounded-lg border bg-muted/25 p-4"
                  >
                    <div className="text-xs text-muted-foreground">#{idx + 1} Highest Expense</div>
                    <div className="mt-1 font-semibold">{item.name}</div>
                    <div className="mt-2 text-xl font-bold text-rose-700 dark:text-rose-400">
                      {formatCurrency(item.totalSpend)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CollapsibleSection>

          <CollapsibleSection
            title="Expense Trends"
            subtitle="Spend vs date over the selected period"
          >
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 lg:max-w-xl">
                <div className="space-y-1.5">
                  <Label>Expense Type</Label>
                  <FormSelect
                    value={expTrendTypeId}
                    onValueChange={setExpTrendTypeId}
                    options={[
                      { value: "overall", label: "Overall expense" },
                      ...db.expenseTypes.map((e) => ({
                        value: e.id,
                        label: e.name,
                      })),
                    ]}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Period</Label>
                  <FormSelect
                    value={expTrendPeriod}
                    onValueChange={(v) => setExpTrendPeriod(v as TrendPeriodPreset)}
                    options={PRESET_PERIOD_OPTIONS}
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <StatTile
                  label="Average Expense"
                  value={formatCurrency(expTrendData.stats.avg)}
                />
                <StatTile
                  label="Lowest Expense"
                  value={formatCurrency(expTrendData.stats.min)}
                />
                <StatTile
                  label="Highest Expense"
                  value={formatCurrency(expTrendData.stats.max)}
                />
              </div>

              <TrendLineChart
                points={expTrendData.points}
                valueFormatter={(v) => `₹${v.toFixed(0)}`}
                yAxisLabel="Spend (₹)"
                strokeColor="#be123c"
              />
            </div>
          </CollapsibleSection>

          <CollapsibleSection
            title="Expense Summary"
            subtitle="Total expense in the selected period"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="grid flex-1 gap-4 sm:grid-cols-2 lg:max-w-xl">
                <div className="space-y-1.5">
                  <Label>Expense Scope</Label>
                  <FormSelect
                    value={expSummaryTypeId}
                    onValueChange={setExpSummaryTypeId}
                    options={[
                      { value: "overall", label: "Overall" },
                      ...db.expenseTypes.map((e) => ({
                        value: e.id,
                        label: e.name,
                      })),
                    ]}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Period</Label>
                  <FormSelect
                    value={expSummaryPeriod}
                    onValueChange={(v) =>
                      setExpSummaryPeriod(v as TrendPeriodPreset)
                    }
                    options={PRESET_PERIOD_OPTIONS}
                  />
                </div>
              </div>

              <div className="rounded-xl border bg-rose-50/70 px-5 py-3 dark:bg-rose-950/30">
                <div className="text-xs text-muted-foreground">Total Expense</div>
                <div className="text-2xl font-bold text-rose-800 dark:text-rose-300">
                  {formatCurrency(expSummaryTotal)}
                </div>
              </div>
            </div>
          </CollapsibleSection>
        </div>
      )}
    </div>
  )
}
