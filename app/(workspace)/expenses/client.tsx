"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import {
  CirclePlus,
  MoreHorizontal,
  Pencil,
  Trash2,
  Wallet,
} from "lucide-react"
import { type ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/layout/data-table/datatable"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { PageActionPermissions } from "@/lib/access-control"
import type { HoaExpenseRecord } from "@/lib/expenses-data"
import { EXPENSE_CATEGORIES } from "@/lib/hoa-masterlist"
import { PERMISSION_ACTION_MONTHS } from "@/lib/workspace"
import { requestJson } from "@/services/api-client"

function ExpenseFormDialog({
  title,
  initial,
  onClose,
  onSaved,
}: {
  title: string
  initial?: HoaExpenseRecord
  onClose: () => void
  onSaved: () => void
}) {
  const [category, setCategory] = useState(
    initial?.category ?? EXPENSE_CATEGORIES[0]
  )
  const [description, setDescription] = useState(initial?.description ?? "")
  const [amount, setAmount] = useState(initial ? String(initial.amount) : "")
  const [month, setMonth] = useState(
    initial?.month ?? PERMISSION_ACTION_MONTHS[PERMISSION_ACTION_MONTHS.length - 1]
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError("")
    try {
      await requestJson(
        "/api/expenses",
        {
          method: initial ? "PATCH" : "POST",
          body: JSON.stringify({
            ...(initial ? { id: initial.id } : {}),
            category,
            description,
            amount: Number(amount),
            month,
          }),
        },
        "Unable to save expense."
      )
      onSaved()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save expense.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent showCloseButton={!busy} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Log HOA operating expenses (guards, utility, streetlights, office,
            covered court, or repairs). Visible as a read-only transparency
            summary on the Residence Dashboard.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="exp-cat">Category</Label>
            <select
              id="exp-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              disabled={busy}
              className="h-10 rounded-md border bg-background px-3 text-sm"
            >
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="exp-desc">Description</Label>
            <Input
              id="exp-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Monthly honorarium for 3 guards"
              disabled={busy}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="exp-amount">Amount (PHP)</Label>
              <Input
                id="exp-amount"
                type="number"
                step="0.01"
                min="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="15000.00"
                disabled={busy}
                required
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="exp-month">Month</Label>
              <select
                id="exp-month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                disabled={busy}
                className="h-10 rounded-md border bg-background px-2.5 text-xs"
              >
                {PERMISSION_ACTION_MONTHS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {error && <p className="text-xs text-destructive">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Saving…" : initial ? "Save changes" : "Add expense"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function ExpensesClient({
  expenses: initialExpenses,
  permissions,
}: {
  expenses: HoaExpenseRecord[]
  permissions: PageActionPermissions
}) {
  const router = useRouter()
  const [expenses, setExpenses] = useState(initialExpenses)
  const [createOpen, setCreateOpen] = useState(false)
  const [editing, setEditing] = useState<HoaExpenseRecord | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  useEffect(() => {
    setExpenses(initialExpenses)
  }, [initialExpenses])

  const totalMonthlyExpenses = expenses.reduce((sum, e) => sum + e.amount, 0)

  async function deleteExpense(id: string) {
    setBusyId(id)
    try {
      await requestJson(
        "/api/expenses",
        {
          method: "DELETE",
          body: JSON.stringify({ id }),
        },
        "Unable to delete expense."
      )
      router.refresh()
    } finally {
      setBusyId(null)
    }
  }

  const columns: ColumnDef<HoaExpenseRecord>[] = [
    {
      accessorKey: "category",
      header: "Category",
      cell: ({ row }) => (
        <Badge variant="secondary">{row.original.category}</Badge>
      ),
    },
    {
      accessorKey: "description",
      header: "Description",
      cell: ({ row }) => (
        <span className="text-sm">{row.original.description || "—"}</span>
      ),
    },
    {
      accessorKey: "month",
      header: "Month",
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          {row.original.month}
        </span>
      ),
    },
    {
      accessorKey: "amount",
      header: "Amount",
      cell: ({ row }) => (
        <span className="font-mono text-sm font-medium">
          PHP{" "}
          {row.original.amount.toLocaleString("en-PH", {
            minimumFractionDigits: 2,
          })}
        </span>
      ),
    },
    {
      accessorKey: "recorded_by",
      header: "Recorded by",
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          {row.original.recorded_by}
        </span>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Actions for ${row.original.category}`}
            >
              <MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-full">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="text-muted-foreground">
                Menu
              </DropdownMenuLabel>
              {permissions.canEdit && (
                <DropdownMenuItem onClick={() => setEditing(row.original)}>
                  <Pencil /> Edit expense
                </DropdownMenuItem>
              )}
            </DropdownMenuGroup>
            {permissions.canDelete && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="text-muted-foreground">
                    Danger zone
                  </DropdownMenuLabel>
                  <DropdownMenuItem
                    variant="destructive"
                    disabled={busyId === row.original.id}
                    onClick={() => deleteExpense(row.original.id)}
                  >
                    <Trash2 /> Delete expense
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ]

  return (
    <div className="grid gap-6">
      <div className="grid gap-3 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              Total Monthly Operating Expenses
            </CardTitle>
            <CardAction>
              <Wallet className="size-4 text-primary" />
            </CardAction>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-2xl font-bold">
              PHP{" "}
              {totalMonthlyExpenses.toLocaleString("en-PH", {
                minimumFractionDigits: 2,
              })}
            </p>
            <CardDescription className="mt-1 text-xs">
              Shared as a read-only transparency breakdown on the Residence
              Dashboard
            </CardDescription>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              Logged Expense Items
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{expenses.length}</p>
            <CardDescription className="mt-1 text-xs">
              Guards, utility, streetlights, office, Gates 1–3, covered court &amp;
              projects
            </CardDescription>
          </CardContent>
        </Card>
      </div>

      {permissions.canAdd && (
        <div className="flex justify-end">
          <Button onClick={() => setCreateOpen(true)}>
            <CirclePlus /> Add expense
          </Button>
        </div>
      )}

      <DataTable
        label="operating expenses"
        data={expenses}
        columns={columns}
      />

      {createOpen && (
        <ExpenseFormDialog
          title="Add Operating Expense"
          onClose={() => setCreateOpen(false)}
          onSaved={() => {
            setCreateOpen(false)
            router.refresh()
          }}
        />
      )}

      {editing && (
        <ExpenseFormDialog
          title="Edit Operating Expense"
          initial={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            router.refresh()
          }}
        />
      )}
    </div>
  )
}
