import { useMemo, useState } from "react"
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
  collectMonthYearOptions,
  formatCurrency,
  formatDisplayDate,
  formatLocalDate,
  getMonthYearKey,
  sortPurchasesAsc,
} from "@/lib/calculations"

export function PriceListPage() {
  const { db, rawProductMap } = useAppDatabase()

  const monthOptions = useMemo(
    () => collectMonthYearOptions(db.purchases.map((p) => p.date)),
    [db.purchases],
  )

  const [selectedMonth, setSelectedMonth] = useState(() =>
    getMonthYearKey(formatLocalDate()),
  )
  const [selectedProduct, setSelectedProduct] = useState("all")

  const productFilterOptions = useMemo(
    () => [
      { value: "all", label: "All products" },
      ...db.rawProducts.map((p) => ({ value: p.id, label: p.name })),
    ],
    [db.rawProducts],
  )

  const rows = useMemo(() => {
    const filtered = sortPurchasesAsc(
      db.purchases.filter((p) => {
        const matchesMonth = getMonthYearKey(p.date) === selectedMonth
        const matchesProduct =
          selectedProduct === "all" || p.productId === selectedProduct
        return matchesMonth && matchesProduct
      }),
    )

    const latestByProduct = new Map<string, (typeof filtered)[number]>()
    for (const p of filtered) {
      latestByProduct.set(p.productId, p)
    }

    return Array.from(latestByProduct.values())
      .map((p) => ({
        productId: p.productId,
        productName: rawProductMap.get(p.productId) ?? "Removed Product",
        lastPricePerKg: p.pricePerKg,
        lastPurchaseDate: p.date,
      }))
      .sort((a, b) => a.productName.localeCompare(b.productName))
  }, [db.purchases, selectedMonth, selectedProduct, rawProductMap])

  return (
    <Card>
      <CardHeader>
        <CardTitle>Raw Material Price List</CardTitle>
        <CardDescription>
          Last purchase price per KG and date for each raw product in the selected month.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:max-w-xl">
          <div className="space-y-1.5">
            <Label htmlFor="price-list-month">Month &amp; Year</Label>
            <FormSelect
              id="price-list-month"
              value={selectedMonth}
              onValueChange={setSelectedMonth}
              options={monthOptions}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="price-list-product">Raw Product Filter</Label>
            <FormSelect
              id="price-list-product"
              value={selectedProduct}
              onValueChange={setSelectedProduct}
              options={productFilterOptions}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product Name</TableHead>
                <TableHead className="text-right">Last Purchase Price per KG</TableHead>
                <TableHead>Last Purchase Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground">
                    No purchase records found for the selected filter.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((r) => (
                  <TableRow key={r.productId}>
                    <TableCell className="font-medium">{r.productName}</TableCell>
                    <TableCell className="text-right font-semibold">
                      {formatCurrency(r.lastPricePerKg)}
                    </TableCell>
                    <TableCell>{formatDisplayDate(r.lastPurchaseDate)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
