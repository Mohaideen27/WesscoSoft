import { useMemo, useState } from "react"
import { CheckCircle2, Pencil } from "lucide-react"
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
import { useAppDatabase } from "@/context/AppDatabaseContext"
import {
  formatCurrency,
  formatDisplayDate,
  formatLocalDate,
  sortExpensesAsc,
} from "@/lib/calculations"

export function ExpensePage() {
  const {
    db,
    expenseTypeMap,
    addExpenseType,
    renameExpenseType,
    removeExpenseType,
    addExpense,
  } = useAppDatabase()

  const [date, setDate] = useState(() => formatLocalDate())
  const [expenseTypeId, setExpenseTypeId] = useState(
    () => db.expenseTypes[0]?.id ?? "",
  )
  const [spend, setSpend] = useState("")
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [savedNotice, setSavedNotice] = useState<string | null>(null)

  const effectiveTypeId = expenseTypeMap.has(expenseTypeId)
    ? expenseTypeId
    : (db.expenseTypes[0]?.id ?? "")

  const expenseTypeOptions = useMemo(
    () => db.expenseTypes.map((e) => ({ value: e.id, label: e.name })),
    [db.expenseTypes],
  )

  const recentExpenses = useMemo(
    () => sortExpensesAsc(db.expenses).reverse().slice(0, 10),
    [db.expenses],
  )

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSavedNotice(null)

    const spendNum = Number(spend)
    if (!date) {
      setError("Please select an expense date.")
      return
    }
    if (!effectiveTypeId) {
      setError("Please select or add an expense type.")
      return
    }
    if (!Number.isFinite(spendNum) || spendNum <= 0) {
      setError("Spend amount must be greater than 0.")
      return
    }

    setSubmitting(true)
    try {
      await addExpense({
        date,
        expenseTypeId: effectiveTypeId,
        spend: spendNum,
      })

      const label = expenseTypeMap.get(effectiveTypeId) ?? "Expense"
      setSavedNotice(
        `Saved ${label} spend of ${formatCurrency(spendNum)} on ${formatDisplayDate(date)}.`,
      )
      setSpend("")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save expense.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Record Expense</CardTitle>
          <CardDescription>
            Log operational expenses to track spending trends and summaries.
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

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="expense-date">Expense Date</Label>
                <Input
                  id="expense-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="expense-name">Expense Name</Label>
                <div className="flex gap-2">
                  <div className="flex-1">
                    <FormSelect
                      id="expense-name"
                      value={effectiveTypeId}
                      onValueChange={setExpenseTypeId}
                      options={expenseTypeOptions}
                      placeholder="Select expense type"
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

              <div className="space-y-1.5">
                <Label htmlFor="expense-spend">Spend (₹)</Label>
                <Input
                  id="expense-spend"
                  type="number"
                  step="any"
                  min="0"
                  placeholder="e.g. 2500"
                  value={spend}
                  onChange={(e) => setSpend(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={submitting}
                className="bg-emerald-700 hover:bg-emerald-800"
              >
                {submitting ? "Saving..." : "Save Expense"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Expenses</CardTitle>
          <CardDescription>Latest expense entries stored in the Django backend.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Expense Name</TableHead>
                  <TableHead className="text-right">Spend</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentExpenses.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-muted-foreground">
                      No expenses recorded yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  recentExpenses.map((e) => (
                    <TableRow key={e.id}>
                      <TableCell>{formatDisplayDate(e.date)}</TableCell>
                      <TableCell className="font-medium">
                        {expenseTypeMap.get(e.expenseTypeId) ?? "Removed Expense"}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {formatCurrency(e.spend)}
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
        title="Manage Expense Types"
        description="Add, rename, or remove expense categories. Changes immediately update the dropdown."
        itemLabel="Expense Type"
        items={db.expenseTypes}
        onAdd={addExpenseType}
        onRename={renameExpenseType}
        onRemove={removeExpenseType}
      />
    </div>
  )
}
