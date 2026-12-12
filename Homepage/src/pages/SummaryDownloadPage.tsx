import { useMemo, useState } from "react"
import { Download, Printer } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { FormSelect } from "@/components/shared/FormSelect"
import { useAppDatabase } from "@/context/AppDatabaseContext"
import {
  addDaysToDate,
  calcStats,
  collectMonthYearOptions,
  daysBetween,
  formatLocalDate,
  formatMonthYearLabel,
  getMonthYearKey,
  sortExpensesAsc,
  sortManufacturingAsc,
  sortPurchasesAsc,
} from "@/lib/calculations"
import {
  downloadCsvFile,
  openPrintablePdfReport,
  type ExportTable,
} from "@/lib/exportUtils"

type ExportSource =
  | "purchase"
  | "price-list"
  | "manufacture-product-detail"
  | "manufactured-product"
  | "expense"
  | "expense-list"
  | "manufacture-product-list"
  | "dashboard-product"
  | "dashboard-manufactured-product"
  | "dashboard-expense"

type DownloadFormat = "csv" | "pdf"

const SOURCE_OPTIONS: { value: ExportSource; label: string }[] = [
  { value: "purchase", label: "Purchase" },
  { value: "price-list", label: "Price List" },
  { value: "manufacture-product-detail", label: "Manufacture Product Detail" },
  { value: "manufactured-product", label: "Manufactured Product" },
  { value: "expense", label: "Expense" },
  { value: "expense-list", label: "Expense List" },
  { value: "manufacture-product-list", label: "Manufacture Product List" },
  { value: "dashboard-product", label: "Dashboard – Product" },
  {
    value: "dashboard-manufactured-product",
    label: "Dashboard – Manufactured Product",
  },
  { value: "dashboard-expense", label: "Dashboard – Expense" },
]

export function SummaryDownloadPage() {
  const { db, rawProductMap, expenseTypeMap, manufacturedProductMap } =
    useAppDatabase()

  const [source, setSource] = useState<ExportSource>("purchase")
  const [period, setPeriod] = useState("overall")
  const [format, setFormat] = useState<DownloadFormat>("csv")
  const [currentYear] = useState(() => new Date().getFullYear())

  const periodOptions = useMemo(() => {
    const allDates = [
      ...db.purchases.map((p) => p.date),
      ...db.manufacturingRecords.map((r) => r.date),
      ...db.expenses.map((e) => e.date),
    ]
    for (let m = 1; m <= 12; m++) {
      allDates.push(`${currentYear}-${String(m).padStart(2, "0")}-01`)
    }
    const monthOptions = collectMonthYearOptions(allDates)
    return [{ value: "overall", label: "Overall data (All Dates)" }, ...monthOptions]
  }, [db.purchases, db.manufacturingRecords, db.expenses, currentYear])

  const exportTable: ExportTable = useMemo(() => {
    const periodLabel =
      period === "overall" ? "Overall Data" : formatMonthYearLabel(period)
    const todayStr = formatLocalDate()

    const matchPeriod = (dateStr: string) =>
      period === "overall" || getMonthYearKey(dateStr) === period

    switch (source) {
      case "purchase": {
        const list = sortPurchasesAsc(db.purchases.filter((p) => matchPeriod(p.date)))
        return {
          title: "Purchase Records",
          subtitle: `Period: ${periodLabel}`,
          headers: [
            "Date",
            "Product Name",
            "Quantity",
            "Unit",
            "Quantity (KG)",
            "Overall Price (INR)",
            "Price Per KG (INR)",
            "Rate Hike Amount (INR)",
            "Rate Hike (%)",
            "Next Purchase After",
          ],
          rows: list.map((p) => [
            p.date,
            rawProductMap.get(p.productId) ?? "Removed Product",
            p.quantity,
            p.unit,
            Number(p.quantityKg.toFixed(3)),
            Number(p.overallPrice.toFixed(2)),
            Number(p.pricePerKg.toFixed(2)),
            p.rateHikeAmount !== null ? Number(p.rateHikeAmount.toFixed(2)) : "",
            p.rateHikePercent !== null ? Number(p.rateHikePercent.toFixed(2)) : "",
            p.nextPurchaseAfter === "never" ? "Never" : `${p.nextPurchaseAfter} days`,
          ]),
        }
      }

      case "price-list": {
        const list = sortPurchasesAsc(db.purchases.filter((p) => matchPeriod(p.date)))
        const latestMap = new Map<string, (typeof list)[number]>()
        for (const p of list) latestMap.set(p.productId, p)
        return {
          title: "Price List",
          subtitle: `Period: ${periodLabel}`,
          headers: [
            "Product Name",
            "Last Purchase Price per KG (INR)",
            "Last Purchase Date",
            "Last Quantity (KG)",
            "Rate Hike (%)",
          ],
          rows: Array.from(latestMap.values()).map((p) => [
            rawProductMap.get(p.productId) ?? "Removed Product",
            Number(p.pricePerKg.toFixed(2)),
            p.date,
            Number(p.quantityKg.toFixed(3)),
            p.rateHikePercent !== null ? Number(p.rateHikePercent.toFixed(2)) : "",
          ]),
        }
      }

      case "manufacture-product-detail": {
        return {
          title: "Manufacture Product Detail (Recipes)",
          subtitle: `Period: ${periodLabel} (Current Recipe Definitions)`,
          headers: [
            "Manufactured Product",
            "Raw Material",
            "Input Qty",
            "Unit",
            "Usable Qty (KG)",
            "Last Raw Price/KG (INR)",
            "Ingredient Cost (INR)",
            "Roasted",
            "Roasting Cost (INR)",
            "Milling Cost (INR)",
            "Dried",
            "Wastage (%)",
            "Line Cost (INR)",
            "Product Overall Cost (INR)",
            "Product Usable Qty (KG)",
            "Product Cost/KG (INR)",
          ],
          rows: db.manufacturedProducts.flatMap((prod) =>
            prod.materialBreakdown.map((b) => [
              prod.name,
              b.rawProductName,
              b.inputQuantity,
              b.unit,
              Number(b.usableQuantityKg.toFixed(3)),
              Number(b.lastPurchasePricePerKg.toFixed(2)),
              Number(b.ingredientCost.toFixed(2)),
              b.roasted ? "Yes" : "No",
              Number(b.roastingCost.toFixed(2)),
              Number(b.millingCost.toFixed(2)),
              b.dried ? "Yes" : "No",
              b.wastagePercent,
              Number(b.totalLineCost.toFixed(2)),
              Number(prod.overallCostPrice.toFixed(2)),
              Number(prod.overallQuantityKg.toFixed(3)),
              Number(prod.costPerKg.toFixed(2)),
            ]),
          ),
        }
      }

      case "manufactured-product": {
        const list = sortManufacturingAsc(
          db.manufacturingRecords.filter((r) => matchPeriod(r.date)),
        )
        return {
          title: "Manufactured Product Batches",
          subtitle: `Period: ${periodLabel}`,
          headers: [
            "Date",
            "Manufactured Product",
            "Quantity Used",
            "Used Unit",
            "Quantity Manufactured",
            "Manufactured Unit",
            "Manufactured (KG)",
            "Overall Cost Price (INR)",
            "Cost Per KG (INR)",
            "Selling Price Per KG (INR)",
            "Rate Hike from Prev Overall Cost (INR)",
            "Profit (%)",
            "Next Manufacture After (Days)",
          ],
          rows: list.map((r) => [
            r.date,
            manufacturedProductMap.get(r.manufacturedProductId)?.name ??
              "Removed Product",
            r.quantityUsed,
            r.quantityUsedUnit,
            r.quantityManufactured,
            r.quantityManufacturedUnit,
            Number(r.quantityManufacturedKg.toFixed(3)),
            Number(r.overallCostPrice.toFixed(2)),
            Number(r.overallCostPerKg.toFixed(2)),
            Number(r.sellingPricePerKg.toFixed(2)),
            r.rateHikeFromPreviousOverallCost !== null
              ? Number(r.rateHikeFromPreviousOverallCost.toFixed(2))
              : "",
            Number(r.profitPercentage.toFixed(2)),
            r.nextManufactureAfterDays,
          ]),
        }
      }

      case "expense": {
        const list = sortExpensesAsc(db.expenses.filter((e) => matchPeriod(e.date)))
        return {
          title: "Expense Records",
          subtitle: `Period: ${periodLabel}`,
          headers: ["Date", "Expense Name", "Spend (INR)"],
          rows: list.map((e) => [
            e.date,
            expenseTypeMap.get(e.expenseTypeId) ?? "Removed Expense",
            Number(e.spend.toFixed(2)),
          ]),
        }
      }

      case "expense-list": {
        const list = sortExpensesAsc(db.expenses.filter((e) => matchPeriod(e.date)))
        const latestMap = new Map<string, (typeof list)[number]>()
        for (const e of list) latestMap.set(e.expenseTypeId, e)
        return {
          title: "Expense List",
          subtitle: `Period: ${periodLabel}`,
          headers: ["Expense Name", "Last Spend (INR)", "Last Expense Date"],
          rows: Array.from(latestMap.values()).map((e) => [
            expenseTypeMap.get(e.expenseTypeId) ?? "Removed Expense",
            Number(e.spend.toFixed(2)),
            e.date,
          ]),
        }
      }

      case "manufacture-product-list": {
        const list = sortManufacturingAsc(
          db.manufacturingRecords.filter((r) => matchPeriod(r.date)),
        )
        const latestMap = new Map<string, (typeof list)[number]>()
        for (const r of list) latestMap.set(r.manufacturedProductId, r)
        return {
          title: "Manufacture Product List",
          subtitle: `Period: ${periodLabel}`,
          headers: [
            "Manufactured Product Name",
            "Last Cost Price per KG (INR)",
            "Last Manufactured Date",
            "Last Selling Price per KG (INR)",
            "Last Profit (%)",
          ],
          rows: Array.from(latestMap.values()).map((r) => [
            manufacturedProductMap.get(r.manufacturedProductId)?.name ??
              "Removed Product",
            Number(r.overallCostPerKg.toFixed(2)),
            r.date,
            Number(r.sellingPricePerKg.toFixed(2)),
            Number(r.profitPercentage.toFixed(2)),
          ]),
        }
      }

      case "dashboard-product": {
        const list = db.purchases.filter((p) => matchPeriod(p.date))
        const grouped = new Map<
          string,
          { qtyKg: number; spend: number; prices: number[]; lastDate: string; next: string }
        >()
        for (const p of sortPurchasesAsc(list)) {
          const cur = grouped.get(p.productId) ?? {
            qtyKg: 0,
            spend: 0,
            prices: [],
            lastDate: p.date,
            next: p.nextPurchaseAfter,
          }
          cur.qtyKg += p.quantityKg
          cur.spend += p.overallPrice
          cur.prices.push(p.pricePerKg)
          cur.lastDate = p.date
          cur.next = p.nextPurchaseAfter
          grouped.set(p.productId, cur)
        }
        return {
          title: "Dashboard – Product Summary",
          subtitle: `Period: ${periodLabel}`,
          headers: [
            "Raw Product",
            "Total Qty Purchased (KG)",
            "Total Purchase Value (INR)",
            "Avg Price/KG (INR)",
            "Min Price/KG (INR)",
            "Max Price/KG (INR)",
            "Last Purchase Date",
            "Days Since Last Purchase",
            "Purchase Overdue",
          ],
          rows: Array.from(grouped.entries()).map(([id, g]) => {
            const stats = calcStats(g.prices)
            const overdue =
              g.next !== "never" &&
              todayStr > addDaysToDate(g.lastDate, Number(g.next))
            return [
              rawProductMap.get(id) ?? "Removed Product",
              Number(g.qtyKg.toFixed(3)),
              Number(g.spend.toFixed(2)),
              Number(stats.avg.toFixed(2)),
              Number(stats.min.toFixed(2)),
              Number(stats.max.toFixed(2)),
              g.lastDate,
              daysBetween(g.lastDate, todayStr),
              overdue ? "Yes" : "No",
            ]
          }),
        }
      }

      case "dashboard-manufactured-product": {
        const list = db.manufacturingRecords.filter((r) => matchPeriod(r.date))
        const grouped = new Map<
          string,
          { qtyKg: number; cost: number; qtys: number[]; lastDate: string; nextDays: number }
        >()
        for (const r of sortManufacturingAsc(list)) {
          const cur = grouped.get(r.manufacturedProductId) ?? {
            qtyKg: 0,
            cost: 0,
            qtys: [],
            lastDate: r.date,
            nextDays: r.nextManufactureAfterDays,
          }
          cur.qtyKg += r.quantityManufacturedKg
          cur.cost += r.overallCostPrice
          cur.qtys.push(r.quantityManufacturedKg)
          cur.lastDate = r.date
          cur.nextDays = r.nextManufactureAfterDays
          grouped.set(r.manufacturedProductId, cur)
        }
        return {
          title: "Dashboard – Manufactured Product Summary",
          subtitle: `Period: ${periodLabel}`,
          headers: [
            "Manufactured Product",
            "Total Qty Produced (KG)",
            "Total Cost Price (INR)",
            "Avg Batch Qty (KG)",
            "Min Batch Qty (KG)",
            "Max Batch Qty (KG)",
            "Last Manufactured Date",
            "Days Since Last Manufacture",
            "Long Stock Overdue",
          ],
          rows: Array.from(grouped.entries()).map(([id, g]) => {
            const stats = calcStats(g.qtys)
            const overdue =
              todayStr > addDaysToDate(g.lastDate, g.nextDays)
            return [
              manufacturedProductMap.get(id)?.name ?? "Removed Product",
              Number(g.qtyKg.toFixed(3)),
              Number(g.cost.toFixed(2)),
              Number(stats.avg.toFixed(2)),
              Number(stats.min.toFixed(2)),
              Number(stats.max.toFixed(2)),
              g.lastDate,
              daysBetween(g.lastDate, todayStr),
              overdue ? "Yes" : "No",
            ]
          }),
        }
      }

      case "dashboard-expense": {
        const list = db.expenses.filter((e) => matchPeriod(e.date))
        const grouped = new Map<string, number[]>()
        for (const e of list) {
          const arr = grouped.get(e.expenseTypeId) ?? []
          arr.push(e.spend)
          grouped.set(e.expenseTypeId, arr)
        }
        return {
          title: "Dashboard – Expense Summary",
          subtitle: `Period: ${periodLabel}`,
          headers: [
            "Expense Type",
            "Entries",
            "Total Spend (INR)",
            "Average Spend (INR)",
            "Lowest Spend (INR)",
            "Highest Spend (INR)",
          ],
          rows: Array.from(grouped.entries()).map(([id, spends]) => {
            const stats = calcStats(spends)
            const total = spends.reduce((s, v) => s + v, 0)
            return [
              expenseTypeMap.get(id) ?? "Removed Expense",
              spends.length,
              Number(total.toFixed(2)),
              Number(stats.avg.toFixed(2)),
              Number(stats.min.toFixed(2)),
              Number(stats.max.toFixed(2)),
            ]
          }),
        }
      }
    }
  }, [
    source,
    period,
    db.purchases,
    db.manufacturedProducts,
    db.manufacturingRecords,
    db.expenses,
    rawProductMap,
    expenseTypeMap,
    manufacturedProductMap,
  ])

  const handleDownload = () => {
    if (format === "csv") {
      const slug = `asm-${source}-${period}`
      downloadCsvFile(slug, exportTable)
    } else {
      openPrintablePdfReport(exportTable)
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Summary Download &amp; Export</CardTitle>
          <CardDescription>
            Export raw inputs and calculated metrics for any page and time period.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="export-source">Page (Data Source)</Label>
              <FormSelect
                id="export-source"
                value={source}
                onValueChange={(v) => setSource(v as ExportSource)}
                options={SOURCE_OPTIONS}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="export-period">Period</Label>
              <FormSelect
                id="export-period"
                value={period}
                onValueChange={setPeriod}
                options={periodOptions}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="export-format">Download Format</Label>
              <FormSelect
                id="export-format"
                value={format}
                onValueChange={(v) => setFormat(v as DownloadFormat)}
                options={[
                  { value: "csv", label: "CSV Spreadsheet (.csv)" },
                  { value: "pdf", label: "Printable PDF Report" },
                ]}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/25 px-4 py-3">
            <div className="text-sm">
              <span className="font-medium">{exportTable.title}</span>
              <span className="text-muted-foreground">
                {" "}
                — {exportTable.subtitle} ({exportTable.rows.length} rows)
              </span>
            </div>
            <Button
              type="button"
              onClick={handleDownload}
              className="gap-2 bg-emerald-700 hover:bg-emerald-800"
            >
              {format === "csv" ? (
                <Download className="size-4" />
              ) : (
                <Printer className="size-4" />
              )}
              Download {format.toUpperCase()}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Export Data Preview */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Export Preview</CardTitle>
          <CardDescription>
            Preview of the exact columns and values included in the download.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  {exportTable.headers.map((h) => (
                    <TableHead key={h} className="whitespace-nowrap">
                      {h}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {exportTable.rows.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={exportTable.headers.length}
                      className="text-center text-muted-foreground"
                    >
                      No records match the selected page and period.
                    </TableCell>
                  </TableRow>
                ) : (
                  exportTable.rows.map((row, rIdx) => (
                    <TableRow key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <TableCell key={cIdx} className="whitespace-nowrap">
                          {cell === "" || cell === null || cell === undefined
                            ? "—"
                            : String(cell)}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
