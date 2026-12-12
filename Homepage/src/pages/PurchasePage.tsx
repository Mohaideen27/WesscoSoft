import { useMemo, useState } from "react"
import { ArrowDownRight, ArrowUpRight, CheckCircle2, Pencil } from "lucide-react"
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
import { ManageListDialog } from "@/components/shared/ManageListDialog"
import { useAppDatabase, type PurchaseSaveResult } from "@/context/AppDatabaseContext"
import {
  formatCurrency,
  formatDisplayDate,
  formatLocalDate,
  formatNumber,
  getLatestPurchaseForProduct,
  sortPurchasesAsc,
  toKg,
} from "@/lib/calculations"
import type { NextPurchaseInterval, WeightUnit } from "@/types/asm"

const UNIT_OPTIONS = [
  { value: "KG", label: "KG" },
  { value: "Gram", label: "Gram" },
]

const INTERVAL_OPTIONS = [
  { value: "7", label: "7 days" },
  { value: "14", label: "14 days" },
  { value: "28", label: "28 days" },
  { value: "never", label: "Never" },
]

export function PurchasePage() {
  const {
    db,
    rawProductMap,
    addRawProduct,
    renameRawProduct,
    removeRawProduct,
    addPurchase,
  } = useAppDatabase()

  const [date, setDate] = useState(() => formatLocalDate())
  const [productId, setProductId] = useState(() => db.rawProducts[0]?.id ?? "")
  const [quantity, setQuantity] = useState("")
  const [unit, setUnit] = useState<WeightUnit>("KG")
  const [overallPrice, setOverallPrice] = useState("")
  const [nextPurchaseAfter, setNextPurchaseAfter] =
    useState<NextPurchaseInterval>("14")

  const [editModalOpen, setEditModalOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saveResult, setSaveResult] = useState<PurchaseSaveResult | null>(null)

  const effectiveProductId = rawProductMap.has(productId)
    ? productId
    : (db.rawProducts[0]?.id ?? "")

  const productOptions = useMemo(
    () => db.rawProducts.map((p) => ({ value: p.id, label: p.name })),
    [db.rawProducts],
  )

  const qtyNum = Number(quantity)
  const priceNum = Number(overallPrice)
  const qtyKg = toKg(qtyNum, unit)
  const livePricePerKg = qtyKg > 0 && priceNum >= 0 ? priceNum / qtyKg : 0

  const previousPurchase = useMemo(() => {
    if (!effectiveProductId) return null
    return getLatestPurchaseForProduct(db.purchases, effectiveProductId, date)
  }, [db.purchases, effectiveProductId, date])

  const liveRateHike = useMemo(() => {
    if (!previousPurchase || livePricePerKg <= 0) return null
    const diff = livePricePerKg - previousPurchase.pricePerKg
    const pct =
      previousPurchase.pricePerKg > 0
        ? (diff / previousPurchase.pricePerKg) * 100
        : null
    return { diff, pct, prevPricePerKg: previousPurchase.pricePerKg }
  }, [previousPurchase, livePricePerKg])

  const recentPurchases = useMemo(
    () => sortPurchasesAsc(db.purchases).reverse().slice(0, 10),
    [db.purchases],
  )

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSaveResult(null)

    if (!date) {
      setError("Please select a purchase date.")
      return
    }
    if (!effectiveProductId) {
      setError("Please select or add a raw product.")
      return
    }
    if (!Number.isFinite(qtyNum) || qtyNum <= 0) {
      setError("Quantity purchased must be greater than 0.")
      return
    }
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      setError("Overall price must be greater than 0.")
      return
    }

    setSubmitting(true)
    try {
      const result = await addPurchase({
        date,
        productId: effectiveProductId,
        quantity: qtyNum,
        unit,
        overallPrice: priceNum,
        nextPurchaseAfter,
      })

      setSaveResult(result)
      setQuantity("")
      setOverallPrice("")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save purchase.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Record Raw Material Purchase</CardTitle>
          <CardDescription>
            Save raw material purchases to update price trends and recalculate manufactured product costs.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
                {error}
              </div>
            )}

            {saveResult && (
              <div className="space-y-2 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100">
                <div className="flex items-center gap-2 font-medium">
                  <CheckCircle2 className="size-4 text-emerald-600" />
                  Purchase saved at {formatCurrency(saveResult.savedPurchase.pricePerKg)} / KG.
                </div>
                {saveResult.impactedProducts.length > 0 && (
                  <div className="text-xs text-emerald-800 dark:text-emerald-200">
                    <span className="font-medium">Manufactured cost impact updated: </span>
                    {saveResult.impactedProducts
                      .map(
                        (p) =>
                          `${p.name} (${formatCurrency(p.previousCostPerKg)} → ${formatCurrency(p.newCostPerKg)}/KG)`,
                      )
                      .join(", ")}
                  </div>
                )}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {/* Purchase Date */}
              <div className="space-y-1.5">
                <Label htmlFor="purchase-date">Purchase Date</Label>
                <Input
                  id="purchase-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>

              {/* Product Name + Edit button */}
              <div className="space-y-1.5 sm:col-span-2 lg:col-span-2">
                <Label htmlFor="purchase-product">Product Name</Label>
                <div className="flex gap-2">
                  <div className="flex-1">
                    <FormSelect
                      id="purchase-product"
                      value={effectiveProductId}
                      onValueChange={setProductId}
                      options={productOptions}
                      placeholder="Select raw product"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="shrink-0 gap-1.5"
                    onClick={() => setEditModalOpen(true)}
                  >
                    <Pencil className="size-3.5" />
                    Edit
                  </Button>
                </div>
              </div>

              {/* Quantity Purchased */}
              <div className="space-y-1.5">
                <Label htmlFor="purchase-qty">Quantity Purchased</Label>
                <Input
                  id="purchase-qty"
                  type="number"
                  step="any"
                  min="0"
                  placeholder="e.g. 50"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  required
                />
              </div>

              {/* Unit */}
              <div className="space-y-1.5">
                <Label htmlFor="purchase-unit">Unit</Label>
                <FormSelect
                  id="purchase-unit"
                  value={unit}
                  onValueChange={(v) => setUnit(v as WeightUnit)}
                  options={UNIT_OPTIONS}
                />
              </div>

              {/* Overall Price */}
              <div className="space-y-1.5">
                <Label htmlFor="purchase-price">Overall Price (₹)</Label>
                <Input
                  id="purchase-price"
                  type="number"
                  step="any"
                  min="0"
                  placeholder="e.g. 3200"
                  value={overallPrice}
                  onChange={(e) => setOverallPrice(e.target.value)}
                  required
                />
              </div>

              {/* Next Purchase After */}
              <div className="space-y-1.5">
                <Label htmlFor="purchase-next">Next Purchase After</Label>
                <FormSelect
                  id="purchase-next"
                  value={nextPurchaseAfter}
                  onValueChange={(v) =>
                    setNextPurchaseAfter(v as NextPurchaseInterval)
                  }
                  options={INTERVAL_OPTIONS}
                />
              </div>

              {/* Read-only Price Per KG */}
              <div className="space-y-1.5">
                <Label htmlFor="purchase-ppk">Price Per KG (Read-only)</Label>
                <Input
                  id="purchase-ppk"
                  readOnly
                  value={livePricePerKg > 0 ? formatCurrency(livePricePerKg) : "—"}
                  className="bg-muted/50 font-semibold"
                />
              </div>

              {/* Rate Hike from Previous Purchase */}
              <div className="space-y-1.5">
                <Label>Rate Hike from Previous Purchase</Label>
                <div className="flex h-8 items-center gap-2 rounded-lg border bg-muted/40 px-3 text-sm">
                  {liveRateHike ? (
                    <>
                      {liveRateHike.diff > 0 ? (
                        <ArrowUpRight className="size-4 text-rose-600" />
                      ) : liveRateHike.diff < 0 ? (
                        <ArrowDownRight className="size-4 text-emerald-600" />
                      ) : null}
                      <span
                        className={
                          liveRateHike.diff > 0
                            ? "font-medium text-rose-600"
                            : liveRateHike.diff < 0
                              ? "font-medium text-emerald-600"
                              : "text-muted-foreground"
                        }
                      >
                        {liveRateHike.diff >= 0 ? "+" : ""}
                        {formatCurrency(liveRateHike.diff)}
                        {liveRateHike.pct !== null
                          ? ` (${liveRateHike.pct >= 0 ? "+" : ""}${liveRateHike.pct.toFixed(1)}%)`
                          : ""}
                      </span>
                    </>
                  ) : (
                    <span className="text-muted-foreground">
                      {previousPurchase
                        ? `Prev: ${formatCurrency(previousPurchase.pricePerKg)}/KG`
                        : "No prior purchase"}
                    </span>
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
                {submitting ? "Saving..." : "Save Purchase"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Recent Purchases Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Purchases</CardTitle>
          <CardDescription>Latest raw material entries stored in the Django backend.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead className="text-right">Quantity</TableHead>
                  <TableHead className="text-right">Overall Price</TableHead>
                  <TableHead className="text-right">Price / KG</TableHead>
                  <TableHead className="text-right">Rate Hike</TableHead>
                  <TableHead>Next Purchase</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentPurchases.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground">
                      No purchases recorded yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  recentPurchases.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell>{formatDisplayDate(p.date)}</TableCell>
                      <TableCell className="font-medium">
                        {rawProductMap.get(p.productId) ?? "Removed Product"}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatNumber(p.quantity)} {p.unit}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(p.overallPrice)}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(p.pricePerKg)}
                      </TableCell>
                      <TableCell className="text-right">
                        {p.rateHikePercent === null ? (
                          <span className="text-xs text-muted-foreground">—</span>
                        ) : (
                          <Badge
                            variant={
                              p.rateHikePercent > 0
                                ? "destructive"
                                : p.rateHikePercent < 0
                                  ? "secondary"
                                  : "outline"
                            }
                          >
                            {p.rateHikePercent >= 0 ? "+" : ""}
                            {p.rateHikePercent.toFixed(1)}%
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {p.nextPurchaseAfter === "never"
                          ? "Never"
                          : `${p.nextPurchaseAfter} days`}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <ManageListDialog
        open={editModalOpen}
        onOpenChange={setEditModalOpen}
        title="Manage Raw Products"
        description="Add, rename, or remove raw products. Changes immediately update the dropdown."
        itemLabel="Raw Product"
        items={db.rawProducts}
        onAdd={addRawProduct}
        onRename={renameRawProduct}
        onRemove={removeRawProduct}
      />
    </div>
  )
}
