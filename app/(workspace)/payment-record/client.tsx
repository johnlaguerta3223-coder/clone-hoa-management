"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import {
  CheckCircle2,
  CirclePlus,
  Clock,
  CreditCard,
  Eye,
  Filter,
  History,
  MoreHorizontal,
  Pencil,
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
import { DisplayValue } from "@/components/ui/display-value"
import { Label } from "@/components/ui/label"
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
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { RecordSheet } from "@/components/workspace/record-sheet"
import {
  CreatePaymentForm,
  EditPaymentDialog,
  PaymentLogsList,
} from "@/app/(workspace)/residence/client"
import type { AccessRole, PageActionPermissions } from "@/lib/access-control"
import {
  PERMISSION_ACTION_MONTHS,
  type ResidencePaymentRecord,
  type ResidenceRecord,
} from "@/lib/workspace"
import { requestJson } from "@/services/api-client"

export type FlattenedPaymentRow = ResidencePaymentRecord & {
  residence_id: string
  registration_no: string
  residence_name: string
  surname: string
  first_name: string
  street: string
  house_number: string
  blk: string
  lot: string
  address_summary: string
}

export function formatRemittanceDate(value: string, fallbackTimestamp?: number) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [yyyy, mm, dd] = value.split("-")
    return `${dd}/${mm}/${yyyy}`
  }
  if (value) return value
  if (fallbackTimestamp) {
    return new Date(fallbackTimestamp).toLocaleDateString("en-GB", {
      timeZone: "Asia/Manila",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    })
  }
  return "—"
}

function doesPeriodIncludeMonth(
  payment: ResidencePaymentRecord,
  selectedMonth: string
): boolean {
  if (!selectedMonth || selectedMonth === "all") return true
  const period = payment.applicable_period || ""
  if (period.toLowerCase().includes(selectedMonth.toLowerCase())) return true

  const months = PERMISSION_ACTION_MONTHS as readonly string[]
  const fromIdx = payment.period_from ? months.indexOf(payment.period_from) : -1
  const toIdx = payment.period_to ? months.indexOf(payment.period_to) : -1
  const targetIdx = months.indexOf(selectedMonth)
  if (fromIdx >= 0 && toIdx >= 0 && targetIdx >= 0) {
    const start = Math.min(fromIdx, toIdx)
    const end = Math.max(fromIdx, toIdx)
    return targetIdx >= start && targetIdx <= end
  }
  return false
}

export function PaymentRecordPageClient({
  residences,
  currentRole,
  permissions,
}: {
  residences: ResidenceRecord[]
  currentRole: AccessRole
  permissions: PageActionPermissions
}) {
  const router = useRouter()
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [periodFilter, setPeriodFilter] = useState<string>("all")
  const [residenceFilter, setResidenceFilter] = useState<string>("all")

  const [createOpen, setCreateOpen] = useState(false)
  const [selectedResidenceForCreate, setSelectedResidenceForCreate] =
    useState<string>(() => residences[0]?.id ?? "")
  const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(
    null
  )
  const [editingPayment, setEditingPayment] =
    useState<FlattenedPaymentRow | null>(null)
  const [logsPayment, setLogsPayment] = useState<FlattenedPaymentRow | null>(
    null
  )
  const [approvingId, setApprovingId] = useState<string | null>(null)

  const canCreate = permissions.canAdd || permissions.canEdit
  const canEdit = permissions.canEdit
  const canApprove = currentRole <= 2 && permissions.canEdit

  const allPayments = useMemo<FlattenedPaymentRow[]>(() => {
    return residences
      .flatMap((res) => {
        const address_summary = [
          res.house_number ? `#${res.house_number}` : "",
          res.blk ? `Blk ${res.blk}` : "",
          res.lot ? `Lot ${res.lot}` : "",
          res.street,
          res.subdivision,
        ]
          .filter(Boolean)
          .join(", ")

        return res.payments.map((payment) => ({
          ...payment,
          residence_id: res.id,
          registration_no: res.registration_no,
          residence_name: res.name,
          surname: res.last_name || res.name.split(" ").slice(-1)[0] || "—",
          first_name: res.first_name || res.name.split(" ")[0] || "—",
          street: res.street || "—",
          house_number: res.house_number || "",
          blk: res.blk || "",
          lot: res.lot || "",
          address_summary,
        }))
      })
      .sort((a, b) => b.created_at - a.created_at)
  }, [residences])

  const selectedPayment = useMemo(
    () => allPayments.find((item) => item.id === selectedPaymentId) ?? null,
    [allPayments, selectedPaymentId]
  )

  const filteredPayments = useMemo(() => {
    return allPayments.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false
      if (residenceFilter !== "all" && item.residence_id !== residenceFilter)
        return false
      if (!doesPeriodIncludeMonth(item, periodFilter)) return false
      return true
    })
  }, [allPayments, statusFilter, residenceFilter, periodFilter])

  const totalAmount = useMemo(
    () => filteredPayments.reduce((sum, p) => sum + p.amount, 0),
    [filteredPayments]
  )

  const totalPaidAmount = useMemo(
    () =>
      filteredPayments
        .filter((p) => p.status === "Paid")
        .reduce((sum, p) => sum + p.amount, 0),
    [filteredPayments]
  )

  const totalPendingCount = useMemo(
    () => filteredPayments.filter((p) => p.status === "Pending").length,
    [filteredPayments]
  )

  async function approvePayment(row: FlattenedPaymentRow) {
    if (approvingId) return
    setApprovingId(row.id)
    try {
      await requestJson(
        "/api/residences",
        {
          method: "PATCH",
          body: JSON.stringify({
            id: row.residence_id,
            action: "approve_payment",
            payment_id: row.id,
          }),
        },
        "Unable to approve payment."
      )
      router.refresh()
    } finally {
      setApprovingId(null)
    }
  }

  const columns: ColumnDef<FlattenedPaymentRow>[] = [
    {
      accessorKey: "paid_at",
      header: "DATE",
      cell: ({ row }) => (
        <span className="font-mono text-xs whitespace-nowrap text-muted-foreground">
          {formatRemittanceDate(
            row.original.paid_at,
            row.original.created_at
          )}
        </span>
      ),
    },
    {
      accessorKey: "surname",
      header: "SURNAME",
      cell: ({ row }) => (
        <span className="text-sm font-medium">{row.original.surname}</span>
      ),
    },
    {
      accessorKey: "first_name",
      header: "FIRST NAME",
      cell: ({ row }) => (
        <span className="text-sm">{row.original.first_name}</span>
      ),
    },
    {
      accessorKey: "street",
      header: "STREET",
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          {row.original.street || "—"}
        </span>
      ),
    },
    {
      accessorKey: "house_number",
      header: "#",
      cell: ({ row }) => (
        <span className="font-mono text-xs text-muted-foreground">
          {row.original.house_number || "—"}
        </span>
      ),
    },
    {
      accessorKey: "blk",
      header: "Blk",
      cell: ({ row }) => (
        <span className="font-mono text-xs text-muted-foreground">
          {row.original.blk || "—"}
        </span>
      ),
    },
    {
      accessorKey: "lot",
      header: "Lot",
      cell: ({ row }) => (
        <span className="font-mono text-xs text-muted-foreground">
          {row.original.lot || "—"}
        </span>
      ),
    },
    {
      accessorKey: "reference_no",
      header: "OR #",
      cell: ({ row }) => (
        <span className="font-mono text-xs font-medium text-primary">
          {row.original.reference_no}
        </span>
      ),
    },
    {
      accessorKey: "amount",
      header: "AMOUNT",
      cell: ({ row }) => (
        <span className="font-mono text-sm font-medium">
          {row.original.amount.toLocaleString("en-PH", {
            minimumFractionDigits: 2,
          })}
        </span>
      ),
    },
    {
      accessorKey: "applicable_period",
      header: "APPLICABLE PERIOD",
      cell: ({ row }) => (
        <Badge variant="secondary">
          {row.original.applicable_period || "—"}
        </Badge>
      ),
    },
    {
      accessorKey: "status",
      header: "STATUS",
      cell: ({ row }) => (
        <Badge
          variant={row.original.status === "Paid" ? "default" : "secondary"}
        >
          {row.original.status}
        </Badge>
      ),
    },
    {
      id: "actors",
      header: "PREPARED BY",
      accessorFn: (row) =>
        `${row.added_by}${row.updated_by ? ` / ${row.updated_by}` : ""}`,
      cell: ({ row }) => (
        <div className="text-xs">
          <div>{row.original.added_by}</div>
          {row.original.updated_by && (
            <div className="text-muted-foreground">
              Edited: {row.original.updated_by}
            </div>
          )}
        </div>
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
              aria-label={`Actions for ${row.original.reference_no}`}
            >
              <MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-full">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="text-muted-foreground">
                Menu
              </DropdownMenuLabel>
              {permissions.canView && (
                <DropdownMenuItem
                  onClick={() => setSelectedPaymentId(row.original.id)}
                >
                  <Eye /> View details
                </DropdownMenuItem>
              )}
              {canEdit && (
                <DropdownMenuItem
                  onClick={() => setEditingPayment(row.original)}
                >
                  <Pencil /> Edit payment
                </DropdownMenuItem>
              )}
              {permissions.canView && (
                <DropdownMenuItem onClick={() => setLogsPayment(row.original)}>
                  <History /> Payment logs ({row.original.logs.length})
                </DropdownMenuItem>
              )}
              {canApprove && row.original.status === "Pending" && (
                <DropdownMenuItem
                  disabled={approvingId === row.original.id}
                  onClick={() => approvePayment(row.original)}
                >
                  <CheckCircle2 className="text-emerald-600" />
                  {approvingId === row.original.id
                    ? "Approving…"
                    : "Approve payment"}
                </DropdownMenuItem>
              )}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ]

  return (
    <div className="grid gap-6">
      {/* Remittance Summary Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-card p-5 shadow-sm">
        <div>
          <p className="text-xs font-bold tracking-widest text-primary uppercase">
            UHVHAI HOA Management System
          </p>
          <h2 className="text-lg font-bold uppercase tracking-wide">
            Remittance Form — Monthly Dues
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <div className="rounded-lg border bg-amber-400/20 px-4 py-2 text-right">
            <p className="text-[11px] font-semibold uppercase text-muted-foreground">
              Remittance Total Amount
            </p>
            <p className="font-mono text-xl font-black">
              PHP{" "}
              {totalAmount.toLocaleString("en-PH", {
                minimumFractionDigits: 2,
              })}
            </p>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              Total Payment Records
            </CardTitle>
            <CardAction>
              <CreditCard className="size-4 text-primary" />
            </CardAction>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{filteredPayments.length}</p>
            <CardDescription className="mt-1 text-xs">
              Filtered payment transactions
            </CardDescription>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              Total Paid Amount
            </CardTitle>
            <CardAction>
              <CheckCircle2 className="size-4 text-primary" />
            </CardAction>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-2xl font-bold text-primary">
              PHP{" "}
              {totalPaidAmount.toLocaleString("en-PH", {
                minimumFractionDigits: 2,
              })}
            </p>
            <CardDescription className="mt-1 text-xs">
              Verified paid dues collected
            </CardDescription>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              Pending Admin Approval
            </CardTitle>
            <CardAction>
              <Clock className="size-4 text-muted-foreground" />
            </CardAction>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{totalPendingCount}</p>
            <CardDescription className="mt-1 text-xs">
              Awaiting administrator verification
            </CardDescription>
          </CardContent>
        </Card>
      </div>

      {/* Filter Dropdowns & Create Payment Button */}
      <div className="flex flex-wrap items-end justify-between gap-3 rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="grid gap-1">
            <Label
              htmlFor="filter-status"
              className="flex items-center gap-1 text-xs text-muted-foreground"
            >
              <Filter className="size-3" /> Status
            </Label>
            <select
              id="filter-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 rounded-md border bg-background px-3 text-xs"
            >
              <option value="all">All Statuses</option>
              <option value="Paid">Paid</option>
              <option value="Pending">Pending</option>
            </select>
          </div>

          <div className="grid gap-1">
            <Label
              htmlFor="filter-period"
              className="text-xs text-muted-foreground"
            >
              Applicable Period (Month)
            </Label>
            <select
              id="filter-period"
              value={periodFilter}
              onChange={(e) => setPeriodFilter(e.target.value)}
              className="h-9 rounded-md border bg-background px-3 text-xs"
            >
              <option value="all">All Periods (Jan 2025 – Dec 2026)</option>
              {PERMISSION_ACTION_MONTHS.map((month) => (
                <option key={month} value={month}>
                  {month}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-1">
            <Label
              htmlFor="filter-residence"
              className="text-xs text-muted-foreground"
            >
              Residence
            </Label>
            <select
              id="filter-residence"
              value={residenceFilter}
              onChange={(e) => setResidenceFilter(e.target.value)}
              className="h-9 max-w-xs rounded-md border bg-background px-3 text-xs"
            >
              <option value="all">All Residences</option>
              {residences.map((res) => (
                <option key={res.id} value={res.id}>
                  {res.registration_no} · {res.name}
                </option>
              ))}
            </select>
          </div>

          {(statusFilter !== "all" ||
            periodFilter !== "all" ||
            residenceFilter !== "all") && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setStatusFilter("all")
                setPeriodFilter("all")
                setResidenceFilter("all")
              }}
            >
              Reset filters
            </Button>
          )}
        </div>

        {canCreate && (
          <Button
            onClick={() => {
              if (!selectedResidenceForCreate && residences[0]?.id) {
                setSelectedResidenceForCreate(residences[0].id)
              }
              setCreateOpen(true)
            }}
            disabled={residences.length === 0}
          >
            <CirclePlus /> Create payment
          </Button>
        )}
      </div>

      {/* All Payments DataTable (Remittance Form Columns) */}
      <DataTable
        label="remittance payment records"
        data={filteredPayments}
        columns={columns}
        onRowClick={
          permissions.canView
            ? (row) => setSelectedPaymentId(row.id)
            : undefined
        }
      />

      {/* View Payment Details Bottom Sheet */}
      {selectedPayment && permissions.canView && (
        <RecordSheet
          title={`Payment ${selectedPayment.reference_no}`}
          description="Complete payment record, residence details, and creation/edit history."
          onClose={() => setSelectedPaymentId(null)}
        >
          <div className="mb-4 grid gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted/20 p-4">
              <div>
                <p className="text-xs text-muted-foreground">
                  OR / Reference No.
                </p>
                <p className="font-mono text-lg font-bold text-primary">
                  {selectedPayment.reference_no}
                </p>
                <p className="text-xs text-muted-foreground">
                  Residence: {selectedPayment.registration_no} ·{" "}
                  {selectedPayment.residence_name}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {canCreate && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      setSelectedResidenceForCreate(
                        selectedPayment.residence_id
                      )
                      setCreateOpen(true)
                    }}
                  >
                    <CirclePlus /> Add payment
                  </Button>
                )}
                {canEdit && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setEditingPayment(selectedPayment)}
                  >
                    <Pencil /> Edit payment
                  </Button>
                )}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <section className="rounded-xl border p-5">
                <h4 className="mb-4 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                  Payment Details (Remittance Form)
                </h4>
                <dl className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-muted-foreground">OR #:</dt>
                    <dd className="mt-0.5 font-mono font-semibold text-primary">
                      {selectedPayment.reference_no}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Status:</dt>
                    <dd className="mt-0.5">
                      <Badge
                        variant={
                          selectedPayment.status === "Paid"
                            ? "default"
                            : "secondary"
                        }
                      >
                        {selectedPayment.status}
                      </Badge>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Date:</dt>
                    <dd className="mt-0.5 font-medium">
                      {formatRemittanceDate(
                        selectedPayment.paid_at,
                        selectedPayment.created_at
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      Applicable Period:
                    </dt>
                    <dd className="mt-0.5 font-medium">
                      <DisplayValue value={selectedPayment.applicable_period} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Amount:</dt>
                    <dd className="mt-0.5 text-base font-bold">
                      PHP{" "}
                      {selectedPayment.amount.toLocaleString("en-PH", {
                        minimumFractionDigits: 2,
                      })}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      Description:
                    </dt>
                    <dd className="mt-0.5 font-medium">
                      <DisplayValue value={selectedPayment.description} />
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-muted-foreground">Notes:</dt>
                    <dd className="mt-0.5 font-medium">
                      <DisplayValue value={selectedPayment.notes} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      Prepared / Created by:
                    </dt>
                    <dd className="mt-0.5 font-medium">
                      <DisplayValue value={selectedPayment.added_by} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      Last edited by:
                    </dt>
                    <dd className="mt-0.5 font-medium">
                      <DisplayValue
                        value={selectedPayment.updated_by || "Not edited yet"}
                      />
                    </dd>
                  </div>
                </dl>
              </section>

              <section className="rounded-xl border p-5">
                <h4 className="mb-4 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                  Residence Information
                </h4>
                <dl className="grid gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-muted-foreground">
                      DSHUD NCR Registration No.:
                    </dt>
                    <dd className="mt-0.5 font-semibold text-primary">
                      {selectedPayment.registration_no}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Surname:</dt>
                    <dd className="mt-0.5 font-medium">
                      {selectedPayment.surname}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      First Name:
                    </dt>
                    <dd className="mt-0.5 font-medium">
                      {selectedPayment.first_name}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Street:</dt>
                    <dd className="mt-0.5 font-medium">
                      <DisplayValue value={selectedPayment.street} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      House # / Blk / Lot:
                    </dt>
                    <dd className="mt-0.5 font-medium">
                      {[
                        selectedPayment.house_number
                          ? `#${selectedPayment.house_number}`
                          : "",
                        selectedPayment.blk ? `Blk ${selectedPayment.blk}` : "",
                        selectedPayment.lot ? `Lot ${selectedPayment.lot}` : "",
                      ]
                        .filter(Boolean)
                        .join(", ") || "—"}
                    </dd>
                  </div>
                </dl>
              </section>
            </div>

            <section className="rounded-xl border p-5">
              <h4 className="mb-4 flex items-center gap-2 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                <History className="size-4" />
                Payment Logs (Who Created & Who Edited — Data per Edit)
              </h4>
              <PaymentLogsList payment={selectedPayment} />
            </section>
          </div>
        </RecordSheet>
      )}

      {/* Edit Payment Dialog */}
      {editingPayment && (
        <EditPaymentDialog
          residenceId={editingPayment.residence_id}
          payment={editingPayment}
          currentRole={currentRole}
          onClose={() => setEditingPayment(null)}
          onSaved={() => {
            setEditingPayment(null)
            router.refresh()
          }}
        />
      )}

      {/* Payment Logs Dialog */}
      {logsPayment && (
        <Dialog open onOpenChange={(open) => !open && setLogsPayment(null)}>
          <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                Payment Logs — {logsPayment.reference_no}
              </DialogTitle>
              <DialogDescription>
                Shows who created and who edited this payment record, along with
                the data recorded on each edit.
              </DialogDescription>
            </DialogHeader>
            <PaymentLogsList payment={logsPayment} />
          </DialogContent>
        </Dialog>
      )}

      {/* Create Payment Dialog */}
      {createOpen && canCreate && (
        <Dialog open onOpenChange={(open) => !open && setCreateOpen(false)}>
          <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Create Payment Record</DialogTitle>
              <DialogDescription>
                Select the residence and record its payment and applicable
                period.
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="create-payment-residence">
                  Select Residence (DSHUD NCR Registration No.)
                </Label>
                <select
                  id="create-payment-residence"
                  value={selectedResidenceForCreate}
                  onChange={(e) =>
                    setSelectedResidenceForCreate(e.target.value)
                  }
                  className="h-10 rounded-md border bg-background px-3 text-sm"
                >
                  {residences.map((res) => (
                    <option key={res.id} value={res.id}>
                      {res.registration_no} · {res.name}
                    </option>
                  ))}
                </select>
              </div>

              {selectedResidenceForCreate && (
                <CreatePaymentForm
                  residenceId={selectedResidenceForCreate}
                  currentRole={currentRole}
                  onCreated={() => {
                    setCreateOpen(false)
                    router.refresh()
                  }}
                  onCancel={() => setCreateOpen(false)}
                />
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
