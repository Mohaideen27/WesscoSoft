import { useMemo, useState } from "react"
import { ArrowDownRight, ArrowUpRight, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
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
  formatCurrency,
  formatDisplayDate,
  formatLocalDate,
  formatNumber,
  getPreviousBatchForProduct,
  sortManufacturingAsc,
  toKg,
} from "@/lib/calculations"
import type { WeightUnit } from "@/types/asm"

const UNIT_OPTIONS = [
  { value: "KG", label: "KG" },
  { value: "Gram", label: "Gram" },
]

export function ManufacturedProductPage() {
  const { db, manufacturedProductMap, addManufacturingRecord } = useAppDatabase()

  const [date, setDate] = useState(() => formatLocalDate())
  const [manufacturedProductId, setManufacturedProductId] = useState(
    () => db.manufacturedProducts[0]?.id ?? "",
  )
  const [quantityUsed, setQuantityUsed] = useState("")
  const [quantityUsedUnit, setQuantityUsedUnit] = useState<WeightUnit>("KG")
  const [quantityManufactured, setQuantityManufactured] = useState("")
  const [quantityManufacturedUnit, setQuantityManufacturedUnit] =
    useState<WeightUnit>("KG")
  const [sellingPricePerKg, setSellingPricePerKg] = useState("")
  const [nextManufactureAfterDays, setNextManufactureAfterDays] = useState("14")

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [savedNotice, setSavedNotice] = useState<string | null>(null)

  const effectiveProductId = manufacturedProductMap.has(manufacturedProductId)
    ? manufacturedProductId
    : (db.manufacturedProducts[0]?.id ?? "")

  const selectedDef = manufacturedProductMap.get(effectiveProductId)

  const productOptions = useMemo(
    () => db.manufacturedProducts.map((p) => ({ value: p.id, label: p.name })),
    [db.manufacturedProducts],
  )

  const overallCostPrice = selectedDef?.overallCostPrice ?? 0
  const qtyMfgNum = Number(quantityManufactured)
  const qtyMfgKg = toKg(qtyMfgNum, quantityManufacturedUnit)
  const liveCostPerKg = qtyMfgKg > 0 ? overallCostPrice / qtyMfgKg : 0

  const previousBatch = useMemo(() => {
    if (!effectiveProductId) return null
    return getPreviousBatchForProduct(db.manufacturingRecords, effectiveProductId)
  }, [db.manufacturingRecords, effectiveProductId])

  const liveRateHike = useMemo(() => {
    if (!previousBatch || !selectedDef) return null
    return overallCostPrice - previousBatch.overallCostPrice
  }, [previousBatch, selectedDef, overallCostPrice])

  const sellingNum = Number(sellingPricePerKg)
  const liveProfitPct =
    sellingNum > 0 && liveCostPerKg > 0
      ? ((sellingNum - liveCostPerKg) / sellingNum) * 100
      : null

  const recentBatches = useMemo(
    () => sortManufacturingAsc(db.manufacturingRecords).reverse().slice(0, 10),
    [db.manufacturingRecords],
  )

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSavedNotice(null)

    const usedNum = Number(quantityUsed)
    const nextDaysNum = Number(nextManufactureAfterDays)

    if (!date) {
      setError("Please select a manufactured date.")
      return
    }
    if (!effectiveProductId) {
      setError("Please select a manufactured product.")
      return
    }
    if (!Number.isFinite(usedNum) || usedNum <= 0) {
      setError("Quantity used must be greater than 0.")
      return
    }
    if (!Number.isFinite(qtyMfgNum) || qtyMfgNum <= 0) {
      setError("Quantity manufactured must be greater than 0.")
      return
    }
    if (!Number.isFinite(sellingNum) || sellingNum <= 0) {
      setError("Selling price per KG must be greater than 0.")
      return
    }
    if (!Number.isFinite(nextDaysNum) || nextDaysNum < 0) {
      setError("Next manufacture after (days) must be 0 or greater.")
      return
    }

    setSubmitting(true)
    try {
      const saved = await addManufacturingRecord({
        date,
        manufacturedProductId: effectiveProductId,
        quantityUsed: usedNum,
        quantityUsedUnit,
        quantityManufactured: qtyMfgNum,
        quantityManufacturedUnit,
        sellingPricePerKg: sellingNum,
        nextManufactureAfterDays: Math.round(nextDaysNum),
      })

      setSavedNotice(
        `Saved ${selectedDef?.name ?? "batch"}: ${formatNumber(saved.quantityManufacturedKg)} KG manufactured at ${formatCurrency(saved.overallCostPerKg)}/KG (${saved.profitPercentage.toFixed(1)}% profit margin).`,
      )
      setQuantityUsed("")
      setQuantityManufactured("")
      setSellingPricePerKg("")
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save manufacturing batch.",
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Record Manufactured Product Batch</CardTitle>
          <CardDescription>
            Log production batches using the latest recipe cost from Manufacture Product Detail.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
                {error}
              </div>
            )}

            {savedNotice && (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100">
                <CheckCircle2 className="size-4 text-emerald-600" />
                {savedNotice}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {/* Manufactured Date */}
              <div className="space-y-1.5">
                <Label htmlFor="mfg-date">Manufactured Date</Label>
                <Input
                  id="mfg-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>

              {/* Manufactured Product Name */}
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="mfg-product">Manufactured Product Name</Label>
                <FormSelect
                  id="mfg-product"
                  value={effectiveProductId}
                  onValueChange={setManufacturedProductId}
                  options={productOptions}
                  placeholder="Select manufactured product"
                />
              </div>

              {/* Quantity Used + Unit */}
              <div className="space-y-1.5">
                <Label htmlFor="mfg-qty-used">Quantity Used</Label>
                <Input
                  id="mfg-qty-used"
                  type="number"
                  step="any"
                  min="0"
                  placeholder="e.g. 15"
                  value={quantityUsed}
                  onChange={(e) => setQuantityUsed(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="mfg-qty-used-unit">Quantity Used Unit</Label>
                <FormSelect
                  id="mfg-qty-used-unit"
                  value={quantityUsedUnit}
                  onValueChange={(v) => setQuantityUsedUnit(v as WeightUnit)}
                  options={UNIT_OPTIONS}
                />
              </div>

              {/* Next Manufacture After */}
              <div className="space-y-1.5">
                <Label htmlFor="mfg-next-days">Next Manufacture After (Days)</Label>
                <Input
                  id="mfg-next-days"
                  type="number"
                  min="0"
                  step="1"
                  value={nextManufactureAfterDays}
                  onChange={(e) => setNextManufactureAfterDays(e.target.value)}
                  required
                />
              </div>

              {/* Quantity Manufactured + Unit */}
              <div className="space-y-1.5">
                <Label htmlFor="mfg-qty-produced">Quantity Manufactured</Label>
                <Input
                  id="mfg-qty-produced"
                  type="number"
                  step="any"
                  min="0"
                  placeholder="e.g. 13.5"
                  value={quantityManufactured}
                  onChange={(e) => setQuantityManufactured(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="mfg-qty-produced-unit">Quantity Manufactured Unit</Label>
                <FormSelect
                  id="mfg-qty-produced-unit"
                  value={quantityManufacturedUnit}
                  onValueChange={(v) =>
                    setQuantityManufacturedUnit(v as WeightUnit)
                  }
                  options={UNIT_OPTIONS}
                />
              </div>

              {/* Selling Price per KG */}
              <div className="space-y-1.5">
                <Label htmlFor="mfg-selling-price">Selling Price per KG (₹)</Label>
                <Input
                  id="mfg-selling-price"
                  type="number"
                  step="any"
                  min="0"
                  placeholder="e.g. 260"
                  value={sellingPricePerKg}
                  onChange={(e) => setSellingPricePerKg(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Calculated Read-Only Metrics */}
            <div className="grid gap-4 rounded-xl border bg-muted/25 p-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">
                  Overall Cost Price (Read-only)
                </Label>
                <div className="text-lg font-semibold">
                  {formatCurrency(overallCostPrice)}
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">
                  Overall Cost Price Per KG
                </Label>
                <div className="text-lg font-semibold">
                  {liveCostPerKg > 0 ? formatCurrency(liveCostPerKg) : "—"}
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">
                  Rate Hike from Previous Overall Cost
                </Label>
                <div className="flex items-center gap-1.5 text-lg font-semibold">
                  {liveRateHike !== null ? (
                    <>
                      {liveRateHike > 0 ? (
                        <ArrowUpRight className="size-4 text-rose-600" />
                      ) : liveRateHike < 0 ? (
                        <ArrowDownRight className="size-4 text-emerald-600" />
                      ) : null}
                      <span
                        className={
                          liveRateHike > 0
                            ? "text-rose-600"
                            : liveRateHike < 0
                              ? "text-emerald-600"
                              : ""
                        }
                      >
                        {liveRateHike >= 0 ? "+" : ""}
                        {formatCurrency(liveRateHike)}
                      </span>
                    </>
                  ) : (
                    <span className="text-sm font-normal text-muted-foreground">
                      No previous batch
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Profit Percentage</Label>
                <div className="text-lg font-semibold">
                  {liveProfitPct !== null ? (
                    <span
                      className={
                        liveProfitPct >= 0 ? "text-emerald-700" : "text-rose-600"
                      }
                    >
                      {liveProfitPct.toFixed(1)}%
                    </span>
                  ) : (
                    <span className="text-sm font-normal text-muted-foreground">—</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={submitting}
                className="bg-emerald-700 hover:bg-emerald-800"
              >
                {submitting ? "Saving..." : "Save Batch"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Manufacturing Batches</CardTitle>
          <CardDescription>Latest batches stored in the Django backend.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead className="text-right">Used</TableHead>
                  <TableHead className="text-right">Manufactured</TableHead>
                  <TableHead className="text-right">Overall Cost</TableHead>
                  <TableHead className="text-right">Cost / KG</TableHead>
                  <TableHead className="text-right">Selling / KG</TableHead>
                  <TableHead className="text-right">Profit %</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentBatches.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center text-muted-foreground">
                      No manufacturing batches recorded yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  recentBatches.map((b) => (
                    <TableRow key={b.id}>
                      <TableCell>{formatDisplayDate(b.date)}</TableCell>
                      <TableCell className="font-medium">
                        {manufacturedProductMap.get(b.manufacturedProductId)?.name ??
                          "Removed Product"}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatNumber(b.quantityUsed)} {b.quantityUsedUnit}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatNumber(b.quantityManufactured)} {b.quantityManufacturedUnit}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(b.overallCostPrice)}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(b.overallCostPerKg)}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(b.sellingPricePerKg)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge
                          variant={b.profitPercentage >= 0 ? "secondary" : "destructive"}
                        >
                          {b.profitPercentage.toFixed(1)}%
                        </Badge>
                      </TableCell>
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
