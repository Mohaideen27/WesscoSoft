import { useState } from "react"
import { ArrowLeft, CheckCircle2, Flame, Pencil, Plus, Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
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
  formatNumber,
  getLastPurchasePricePerKg,
} from "@/lib/calculations"
import type {
  ManufacturedProductDefinition,
  RawMaterialLine,
  WeightUnit,
} from "@/types/asm"

interface MaterialDraft {
  id: string
  rawProductId: string
  quantityUsed: string
  unit: WeightUnit
  roasted: boolean
  roastedPricePerKg: string
  millingCost: string
  dried: boolean
  wastagePercent: string
}

export type DetailViewMode =
  | { type: "list" }
  | { type: "form"; editingId?: string }
  | { type: "review"; product: ManufacturedProductDefinition }

interface ManufactureProductDetailPageProps {
  viewMode: DetailViewMode
  onChangeViewMode: (mode: DetailViewMode) => void
}

function createEmptyMaterial(defaultRawId: string): MaterialDraft {
  return {
    id: `line-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    rawProductId: defaultRawId,
    quantityUsed: "",
    unit: "KG",
    roasted: false,
    roastedPricePerKg: "",
    millingCost: "0",
    dried: false,
    wastagePercent: "0",
  }
}

function toDraftLines(product: ManufacturedProductDefinition): MaterialDraft[] {
  return product.materials.map((m) => ({
    id: m.id,
    rawProductId: m.rawProductId,
    quantityUsed: String(m.quantityUsed),
    unit: m.unit,
    roasted: m.roasted,
    roastedPricePerKg: String(m.roastedPricePerKg || ""),
    millingCost: String(m.millingCost ?? 0),
    dried: m.dried,
    wastagePercent: String(m.wastagePercent ?? 0),
  }))
}

export function ManufactureProductDetailPage({
  viewMode,
  onChangeViewMode,
}: ManufactureProductDetailPageProps) {
  const { db, saveManufacturedProduct, deleteManufacturedProduct } = useAppDatabase()

  const defaultRawId = db.rawProducts[0]?.id ?? ""
  const rawOptions = db.rawProducts.map((r) => ({ value: r.id, label: r.name }))

  const [productName, setProductName] = useState("")
  const [materials, setMaterials] = useState<MaterialDraft[]>(() => [
    createEmptyMaterial(defaultRawId),
  ])
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [initializedForKey, setInitializedForKey] = useState<string>("list")

  // Sync form state whenever viewMode switches to a different edit/add target
  const modeKey =
    viewMode.type === "form" ? `form-${viewMode.editingId ?? "new"}` : viewMode.type
  if (modeKey !== initializedForKey) {
    setInitializedForKey(modeKey)
    setFormError(null)
    if (viewMode.type === "form") {
      if (viewMode.editingId) {
        const existing = db.manufacturedProducts.find(
          (p) => p.id === viewMode.editingId,
        )
        if (existing) {
          setProductName(existing.name)
          setMaterials(
            existing.materials.length > 0
              ? toDraftLines(existing)
              : [createEmptyMaterial(defaultRawId)],
          )
        }
      } else {
        setProductName("")
        setMaterials([createEmptyMaterial(defaultRawId)])
      }
    }
  }

  const updateLine = (lineId: string, patch: Partial<MaterialDraft>) => {
    setMaterials((prev) =>
      prev.map((line) => (line.id === lineId ? { ...line, ...patch } : line)),
    )
  }

  const handleSaveRecipe = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)

    if (!productName.trim()) {
      setFormError("Please enter a manufactured product name.")
      return
    }
    if (materials.length === 0) {
      setFormError("Please add at least one raw material line.")
      return
    }

    const parsedLines: RawMaterialLine[] = []
    for (let i = 0; i < materials.length; i++) {
      const m = materials[i]
      const qty = Number(m.quantityUsed)
      const milling = Number(m.millingCost || 0)
      const roastPrice = m.roasted ? Number(m.roastedPricePerKg || 0) : 0
      const wastage = m.dried ? Number(m.wastagePercent || 0) : 0

      if (!m.rawProductId) {
        setFormError(`Row ${i + 1}: Please select a raw material.`)
        return
      }
      if (!Number.isFinite(qty) || qty <= 0) {
        setFormError(`Row ${i + 1}: Quantity used must be greater than 0.`)
        return
      }
      if (!Number.isFinite(milling) || milling < 0) {
        setFormError(`Row ${i + 1}: Milling cost cannot be negative.`)
        return
      }
      if (m.roasted && (!Number.isFinite(roastPrice) || roastPrice < 0)) {
        setFormError(`Row ${i + 1}: Roasted price per KG must be 0 or higher.`)
        return
      }
      if (m.dried && (!Number.isFinite(wastage) || wastage < 0 || wastage >= 100)) {
        setFormError(`Row ${i + 1}: Wastage % must be between 0 and 99.9.`)
        return
      }

      parsedLines.push({
        id: m.id,
        rawProductId: m.rawProductId,
        quantityUsed: qty,
        unit: m.unit,
        roasted: m.roasted,
        roastedPricePerKg: roastPrice,
        millingCost: milling,
        dried: m.dried,
        wastagePercent: wastage,
      })
    }

    setSubmitting(true)
    try {
      const saved = await saveManufacturedProduct({
        id: viewMode.type === "form" ? viewMode.editingId : undefined,
        name: productName.trim(),
        materials: parsedLines,
      })

      onChangeViewMode({ type: "review", product: saved })
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to save manufactured product.",
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (viewMode.type === "review") {
    const prod = viewMode.product
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="size-4 text-emerald-600" />
            Saved &ldquo;{prod.name}&rdquo; recipe and recalculated cost breakdown.
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onChangeViewMode({ type: "form", editingId: prod.id })}
            >
              <Pencil className="mr-1.5 size-3.5" />
              Edit Recipe
            </Button>
            <Button
              type="button"
              size="sm"
              className="bg-emerald-700 hover:bg-emerald-800"
              onClick={() => onChangeViewMode({ type: "list" })}
            >
              Back to List
            </Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Overall Cost Price</CardDescription>
              <CardTitle className="text-2xl">{formatCurrency(prod.overallCostPrice)}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Overall Quantity Used (Usable)</CardDescription>
              <CardTitle className="text-2xl">{formatNumber(prod.overallQuantityKg, 3)} KG</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Calculated Cost / KG</CardDescription>
              <CardTitle className="text-2xl">{formatCurrency(prod.costPerKg)}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Roasting Status</CardDescription>
              <CardTitle className="flex items-center gap-2 text-lg">
                {prod.isRoasted ? (
                  <Badge className="gap-1 bg-amber-600 text-white hover:bg-amber-600">
                    <Flame className="size-3.5" />
                    Roasted
                  </Badge>
                ) : (
                  <Badge variant="secondary">Not Roasted</Badge>
                )}
              </CardTitle>
            </CardHeader>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Raw Material Cost Breakdown</CardTitle>
            <CardDescription>
              Calculated using the latest purchase price per KG, milling cost, roasting cost, and drying wastage.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Raw Material</TableHead>
                    <TableHead className="text-right">Quantity</TableHead>
                    <TableHead className="text-right">Usable (KG)</TableHead>
                    <TableHead className="text-right">Last Price / KG</TableHead>
                    <TableHead className="text-right">Ingredient</TableHead>
                    <TableHead className="text-right">Roasting</TableHead>
                    <TableHead className="text-right">Milling</TableHead>
                    <TableHead className="text-right">Cost Contribution</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {prod.materialBreakdown.map((b) => (
                    <TableRow key={b.lineId}>
                      <TableCell className="font-medium">
                        <div>{b.rawProductName}</div>
                        <div className="flex flex-wrap gap-1 pt-1">
                          {b.roasted && (
                            <Badge variant="outline" className="text-[10px]">
                              Roasted
                            </Badge>
                          )}
                          {b.dried && (
                            <Badge variant="outline" className="text-[10px]">
                              Dried ({b.wastagePercent}% wastage)
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        {formatNumber(b.inputQuantity)} {b.unit}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatNumber(b.usableQuantityKg, 3)} KG
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(b.lastPurchasePricePerKg)}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(b.ingredientCost)}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(b.roastingCost)}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(b.millingCost)}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {formatCurrency(b.totalLineCost)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (viewMode.type === "form") {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <div>
              <CardTitle>
                {viewMode.editingId
                  ? "Edit Manufactured Product Recipe"
                  : "Add Manufactured Product"}
              </CardTitle>
              <CardDescription>
                Define raw materials, roasting, milling, and drying wastage to compute cost price.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onChangeViewMode({ type: "list" })}
            >
              <ArrowLeft className="mr-1.5 size-4" />
              Cancel
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveRecipe} className="space-y-6">
            {formError && (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
                {formError}
              </div>
            )}

            <div className="max-w-md space-y-1.5">
              <Label htmlFor="mfg-detail-name">Manufactured Product Name</Label>
              <Input
                id="mfg-detail-name"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="e.g. Roasted Ragi Health Mix"
                required
              />
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Raw Material Lines</h3>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setMaterials((prev) => [...prev, createEmptyMaterial(defaultRawId)])
                  }
                >
                  <Plus className="mr-1.5 size-4" />
                  Add Raw Material
                </Button>
              </div>

              <div className="space-y-4">
                {materials.map((line, idx) => {
                  const lastPrice = line.rawProductId
                    ? getLastPurchasePricePerKg(db.purchases, line.rawProductId)
                    : 0
                  return (
                    <div
                      key={line.id}
                      className="space-y-4 rounded-xl border bg-muted/20 p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-sm font-medium">
                          <span>Ingredient #{idx + 1}</span>
                          {line.rawProductId && (
                            <span className="text-xs text-muted-foreground">
                              (Last Purchase: {formatCurrency(lastPrice)}/KG)
                            </span>
                          )}
                        </div>
                        {materials.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              setMaterials((prev) =>
                                prev.filter((item) => item.id !== line.id),
                              )
                            }
                            aria-label={`Remove row ${idx + 1}`}
                          >
                            <Trash2 className="size-4 text-destructive" />
                          </Button>
                        )}
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <div className="space-y-1.5">
                          <Label>Raw Material</Label>
                          <FormSelect
                            value={line.rawProductId}
                            onValueChange={(val) =>
                              updateLine(line.id, { rawProductId: val })
                            }
                            options={rawOptions}
                            placeholder="Select raw material"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <Label>Quantity Used</Label>
                          <Input
                            type="number"
                            step="any"
                            min="0"
                            placeholder="e.g. 10"
                            value={line.quantityUsed}
                            onChange={(e) =>
                              updateLine(line.id, { quantityUsed: e.target.value })
                            }
                            required
                          />
                        </div>

                        <div className="space-y-1.5">
                          <Label>Unit</Label>
                          <FormSelect
                            value={line.unit}
                            onValueChange={(val) =>
                              updateLine(line.id, { unit: val as WeightUnit })
                            }
                            options={[
                              { value: "KG", label: "KG" },
                              { value: "Gram", label: "Gram" },
                            ]}
                          />
                        </div>

                        <div className="space-y-1.5">
                          <Label>Milling Cost (₹)</Label>
                          <Input
                            type="number"
                            step="any"
                            min="0"
                            placeholder="0"
                            value={line.millingCost}
                            onChange={(e) =>
                              updateLine(line.id, { millingCost: e.target.value })
                            }
                          />
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <div className="flex items-center gap-2.5 pt-2">
                          <Checkbox
                            id={`roasted-${line.id}`}
                            checked={line.roasted}
                            onCheckedChange={(checked) =>
                              updateLine(line.id, {
                                roasted: Boolean(checked),
                                roastedPricePerKg: checked ? line.roastedPricePerKg : "",
                              })
                            }
                          />
                          <Label htmlFor={`roasted-${line.id}`} className="cursor-pointer">
                            Roasted
                          </Label>
                        </div>

                        <div className="space-y-1.5">
                          <Label htmlFor={`roast-price-${line.id}`}>
                            Roasted Price per KG (₹)
                          </Label>
                          <Input
                            id={`roast-price-${line.id}`}
                            type="number"
                            step="any"
                            min="0"
                            disabled={!line.roasted}
                            placeholder={line.roasted ? "e.g. 25" : "Disabled"}
                            value={line.roastedPricePerKg}
                            onChange={(e) =>
                              updateLine(line.id, {
                                roastedPricePerKg: e.target.value,
                              })
                            }
                          />
                        </div>

                        <div className="flex items-center gap-2.5 pt-2">
                          <Checkbox
                            id={`dried-${line.id}`}
                            checked={line.dried}
                            onCheckedChange={(checked) =>
                              updateLine(line.id, {
                                dried: Boolean(checked),
                                wastagePercent: checked ? line.wastagePercent : "0",
                              })
                            }
                          />
                          <Label htmlFor={`dried-${line.id}`} className="cursor-pointer">
                            Dried
                          </Label>
                        </div>

                        <div className="space-y-1.5">
                          <Label htmlFor={`wastage-${line.id}`}>Wastage (%)</Label>
                          <div className="relative">
                            <Input
                              id={`wastage-${line.id}`}
                              type="number"
                              step="any"
                              min="0"
                              max="99.9"
                              disabled={!line.dried}
                              placeholder="0"
                              className="pr-8"
                              value={line.wastagePercent}
                              onChange={(e) =>
                                updateLine(line.id, {
                                  wastagePercent: e.target.value,
                                })
                              }
                            />
                            <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-xs text-muted-foreground">
                              %
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onChangeViewMode({ type: "list" })}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="bg-emerald-700 hover:bg-emerald-800"
              >
                {submitting ? "Saving..." : "Save Manufactured Product"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    )
  }

  // Main List view
  return (
    <Card>
      <CardHeader>
        <CardTitle>Manufactured Product Recipes</CardTitle>
        <CardDescription>
          Manage manufactured product formulations, raw material proportions, and calculated costs.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Manufactured Product Name</TableHead>
                <TableHead className="text-right">Ingredients</TableHead>
                <TableHead className="text-right">Usable Qty (KG)</TableHead>
                <TableHead className="text-right">Overall Cost</TableHead>
                <TableHead className="text-right">Cost / KG</TableHead>
                <TableHead>Roasted</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {db.manufacturedProducts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground">
                    No manufactured products yet. Click &ldquo;Add&rdquo; above to create one.
                  </TableCell>
                </TableRow>
              ) : (
                db.manufacturedProducts.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell className="font-medium">
                      <button
                        type="button"
                        className="text-left hover:underline"
                        onClick={() => onChangeViewMode({ type: "review", product })}
                      >
                        {product.name}
                      </button>
                    </TableCell>
                    <TableCell className="text-right">{product.materials.length}</TableCell>
                    <TableCell className="text-right">
                      {formatNumber(product.overallQuantityKg, 3)} KG
                    </TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(product.overallCostPrice)}
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {formatCurrency(product.costPerKg)}
                    </TableCell>
                    <TableCell>
                      {product.isRoasted ? (
                        <Badge className="bg-amber-600 text-white hover:bg-amber-600">
                          Yes
                        </Badge>
                      ) : (
                        <Badge variant="secondary">No</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            onChangeViewMode({ type: "form", editingId: product.id })
                          }
                        >
                          <Pencil className="mr-1.5 size-3.5" />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => void deleteManufacturedProduct(product.id)}
                          aria-label={`Delete ${product.name}`}
                        >
                          <Trash2 className="size-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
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
