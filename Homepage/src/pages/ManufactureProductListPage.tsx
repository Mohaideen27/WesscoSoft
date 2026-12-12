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
  sortManufacturingAsc,
} from "@/lib/calculations"

export function ManufactureProductListPage() {
  const { db, manufacturedProductMap } = useAppDatabase()

  const monthOptions = useMemo(
    () => collectMonthYearOptions(db.manufacturingRecords.map((r) => r.date)),
    [db.manufacturingRecords],
  )

  const [selectedMonth, setSelectedMonth] = useState(() =>
    getMonthYearKey(formatLocalDate()),
  )
  const [selectedProduct, setSelectedProduct] = useState("all")

  const productFilterOptions = useMemo(
    () => [
      { value: "all", label: "All products" },
      ...db.manufacturedProducts.map((p) => ({ value: p.id, label: p.name })),
    ],
    [db.manufacturedProducts],
  )

  const rows = useMemo(() => {
    const filtered = sortManufacturingAsc(
      db.manufacturingRecords.filter((r) => {
        const matchesMonth = getMonthYearKey(r.date) === selectedMonth
        const matchesProduct =
          selectedProduct === "all" || r.manufacturedProductId === selectedProduct
        return matchesMonth && matchesProduct
      }),
    )

    const latestByProduct = new Map<string, (typeof filtered)[number]>()
    for (const item of filtered) {
      latestByProduct.set(item.manufacturedProductId, item)
    }

    return Array.from(latestByProduct.values())
      .map((item) => ({
        manufacturedProductId: item.manufacturedProductId,
        productName:
          manufacturedProductMap.get(item.manufacturedProductId)?.name ??
          "Removed Product",
        lastCostPricePerKg: item.overallCostPerKg,
        lastManufacturedDate: item.date,
      }))
      .sort((a, b) => a.productName.localeCompare(b.productName))
  }, [
    db.manufacturingRecords,
    selectedMonth,
    selectedProduct,
    manufacturedProductMap,
  ])

  return (
    <Card>
      <CardHeader>
        <CardTitle>Manufacture Product List</CardTitle>
        <CardDescription>
          Last cost price per KG and manufactured date for each product in the selected month.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:max-w-xl">
          <div className="space-y-1.5">
            <Label htmlFor="mfg-list-month">Month &amp; Year</Label>
            <FormSelect
              id="mfg-list-month"
              value={selectedMonth}
              onValueChange={setSelectedMonth}
              options={monthOptions}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mfg-list-product">Manufactured Product Filter</Label>
            <FormSelect
              id="mfg-list-product"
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
                <TableHead>Manufactured Product Name</TableHead>
                <TableHead className="text-right">Last Cost Price per KG</TableHead>
                <TableHead>Last Manufactured Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground">
                    No manufacturing records found for the selected filter.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((r) => (
                  <TableRow key={r.manufacturedProductId}>
                    <TableCell className="font-medium">{r.productName}</TableCell>
                    <TableCell className="text-right font-semibold">
                      {formatCurrency(r.lastCostPricePerKg)}
                    </TableCell>
                    <TableCell>{formatDisplayDate(r.lastManufacturedDate)}</TableCell>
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
