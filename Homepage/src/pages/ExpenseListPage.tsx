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
  sortExpensesAsc,
} from "@/lib/calculations"

export function ExpenseListPage() {
  const { db, expenseTypeMap } = useAppDatabase()

  const monthOptions = useMemo(
    () => collectMonthYearOptions(db.expenses.map((e) => e.date)),
    [db.expenses],
  )

  const [selectedMonth, setSelectedMonth] = useState(() =>
    getMonthYearKey(formatLocalDate()),
  )
  const [selectedType, setSelectedType] = useState("all")

  const expenseFilterOptions = useMemo(
    () => [
      { value: "all", label: "All expenses" },
      ...db.expenseTypes.map((t) => ({ value: t.id, label: t.name })),
    ],
    [db.expenseTypes],
  )

  const rows = useMemo(() => {
    const filtered = sortExpensesAsc(
      db.expenses.filter((e) => {
        const matchesMonth = getMonthYearKey(e.date) === selectedMonth
        const matchesType =
          selectedType === "all" || e.expenseTypeId === selectedType
        return matchesMonth && matchesType
      }),
    )

    const latestByType = new Map<string, (typeof filtered)[number]>()
    for (const item of filtered) {
      latestByType.set(item.expenseTypeId, item)
    }

    return Array.from(latestByType.values())
      .map((item) => ({
        expenseTypeId: item.expenseTypeId,
        expenseName: expenseTypeMap.get(item.expenseTypeId) ?? "Removed Expense",
        lastSpend: item.spend,
        lastExpenseDate: item.date,
      }))
      .sort((a, b) => a.expenseName.localeCompare(b.expenseName))
  }, [db.expenses, selectedMonth, selectedType, expenseTypeMap])

  return (
    <Card>
      <CardHeader>
        <CardTitle>Expense List</CardTitle>
        <CardDescription>
          Last spend and date for each expense type in the selected month.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:max-w-xl">
          <div className="space-y-1.5">
            <Label htmlFor="expense-list-month">Month &amp; Year</Label>
            <FormSelect
              id="expense-list-month"
              value={selectedMonth}
              onValueChange={setSelectedMonth}
              options={monthOptions}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="expense-list-type">Expense Type Filter</Label>
            <FormSelect
              id="expense-list-type"
              value={selectedType}
              onValueChange={setSelectedType}
              options={expenseFilterOptions}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Expense Name</TableHead>
                <TableHead className="text-right">Last Spend</TableHead>
                <TableHead>Last Expense Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground">
                    No expense records found for the selected filter.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((r) => (
                  <TableRow key={r.expenseTypeId}>
                    <TableCell className="font-medium">{r.expenseName}</TableCell>
                    <TableCell className="text-right font-semibold">
                      {formatCurrency(r.lastSpend)}
                    </TableCell>
                    <TableCell>{formatDisplayDate(r.lastExpenseDate)}</TableCell>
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
