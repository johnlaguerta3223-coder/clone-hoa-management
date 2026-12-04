"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import {
  AlertCircle,
  CheckCircle2,
  CirclePlus,
  Clock,
  CreditCard,
  Eye,
  Filter,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  CreatePaymentForm,
  EditPaymentDialog,
  PaymentLogsList,
} from "@/app/(workspace)/residence/client"
import { formatRemittanceDate } from "@/app/(workspace)/payment-record/client"
import type { AccessRole, PageActionPermissions } from "@/lib/access-control"
import {
  effectiveCollectorStatus,
  summarizeResidenceDues,
  type CollectorStatus,
} from "@/lib/collector-status"
import { formatFullDate } from "@/lib/date-format"
import { formatMonthsLabel } from "@/lib/payment-months"
import {
  PERMISSION_ACTION_MONTHS,
  type ResidencePaymentRecord,
  type ResidenceRecord,
} from "@/lib/workspace"

type CollectorResidenceStatus = "Not Paid" | "Pending Approval" | "Paid"

type CollectorResidenceRow = ResidenceRecord & {
  collection_status: CollectorResidenceStatus
  latest_payment: ResidencePaymentRecord | null
  matching_payments: ResidencePaymentRecord[]
  overdue_months: string[]
  visit_status: CollectorStatus
  visit_status_manual: boolean
}

function collectorStatusVariant(
  status: CollectorStatus
): "default" | "secondary" | "destructive" {
  if (status === "Paid") return "default"
  if (
    status === "Overdue" ||
    status === "Refused to Pay" ||
    status === "Unpaid"
  ) {
    return "destructive"
  }
  return "secondary"
}

function CollectorStatusPill({ status }: { status: CollectorStatus }) {
  return <Badge variant={collectorStatusVariant(status)}>{status}</Badge>
}

function CollectorStatusHistory({
  residence,
  currentMonth,
}: {
  residence: ResidenceRecord
  currentMonth: string
}) {
  const dues = summarizeResidenceDues(residence.payments ?? [], currentMonth)
  const visit = effectiveCollectorStatus(residence.collector_status, dues)
  const logs = residence.collector_status_logs ?? []

  return (
    <div className="space-y-2 rounded-xl border border-border/80 bg-muted/20 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Collector Status ({currentMonth})
        </p>
        <CollectorStatusPill status={visit.status} />
      </div>
      {dues.overdue_months.length ? (
        <p className="text-xs font-medium text-red-700 dark:text-red-300">
          Overdue {dues.overdue_months.length} month
          {dues.overdue_months.length === 1 ? "" : "s"}:{" "}
          {formatMonthsLabel(dues.overdue_months)}
          {dues.previous_month_unpaid
            ? ` · previous month (${dues.previous_month}) unpaid`
            : ""}
        </p>
      ) : null}
      {logs.length ? (
        <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
          {logs.map((log) => (
            <div
              key={log.id}
              className="rounded-lg border border-border/60 bg-background px-3 py-2 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CollectorStatusPill status={log.status} />
                <span className="text-[11px] text-muted-foreground">
                  {formatFullDate(log.updated_at, true)}
                </span>
              </div>
              {log.notes ? (
                <p className="mt-1 text-foreground">“{log.notes}”</p>
              ) : null}
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {log.auto ? "Auto (terminal payment)" : "Set"} by{" "}
                {log.updated_by_name}
                {log.month ? ` · ${log.month}` : ""}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">
          No collector status updates yet.
        </p>
      )}
    </div>
  )
}

function doesPaymentCoverMonth(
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

export function CollectorPaymentsClient({
  residences,
  currentMonth,
  currentRole,
  permissions,
}: {
  residences: ResidenceRecord[]
  currentMonth: string
  currentRole: AccessRole
  permissions: PageActionPermissions
}) {
  const router = useRouter()
  const [periodFilter, setPeriodFilter] = useState<string>("all")
  const [activeTab, setActiveTab] = useState<string>("unpaid")
  const [paymentModalResidenceId, setPaymentModalResidenceId] = useState<
    string | null
  >(null)
  const [showCreatePaymentAside, setShowCreatePaymentAside] = useState(true)
  const [editingPayment, setEditingPayment] = useState<{
    residenceId: string
    payment: ResidencePaymentRecord
  } | null>(null)

  const rows = useMemo<CollectorResidenceRow[]>(() => {
    return residences.map((res) => {
      const allPayments = [...(res.payments ?? [])].sort(
        (a, b) => (b.created_at ?? 0) - (a.created_at ?? 0)
      )
      const matchingPayments = allPayments.filter((p) =>
        doesPaymentCoverMonth(p, periodFilter)
      )
      const hasPaid = matchingPayments.some((p) => p.status === "Paid")
      const hasPending = matchingPayments.some((p) => p.status === "Pending")

      let collection_status: CollectorResidenceStatus = "Not Paid"
      if (hasPaid) {
        collection_status = "Paid"
      } else if (hasPending) {
        collection_status = "Pending Approval"
      }

      const dues = summarizeResidenceDues(allPayments, currentMonth)
      const visit = effectiveCollectorStatus(res.collector_status, dues)

      return {
        ...res,
        collection_status,
        latest_payment: matchingPayments[0] ?? allPayments[0] ?? null,
        matching_payments: matchingPayments,
        overdue_months: dues.overdue_months,
        visit_status: visit.status,
        visit_status_manual: visit.manual,
      }
    })
  }, [residences, periodFilter, currentMonth])

  const overdueRows = useMemo(
    () => rows.filter((r) => r.overdue_months.length > 0),
    [rows]
  )
  const collectorUpdates = useMemo(
    () =>
      residences
        .flatMap((res) =>
          (res.collector_status_logs ?? [])
            .filter((log) => !log.auto)
            .map((log) => ({ ...log, residence: res }))
        )
        .sort((a, b) => b.updated_at - a.updated_at),
    [residences]
  )

  const unpaidRows = useMemo(
    () => rows.filter((r) => r.collection_status === "Not Paid"),
    [rows]
  )
  const pendingRows = useMemo(
    () => rows.filter((r) => r.collection_status === "Pending Approval"),
    [rows]
  )
  const paidRows = useMemo(
    () => rows.filter((r) => r.collection_status === "Paid"),
    [rows]
  )

  const paymentModalResidence = useMemo(
    () => residences.find((item) => item.id === paymentModalResidenceId) ?? null,
    [residences, paymentModalResidenceId]
  )

  const columns: ColumnDef<CollectorResidenceRow>[] = [
    {
      accessorKey: "registration_no",
      header: "DHSUD-NCR Reg. No.",
      cell: ({ row }) => (
        <span className="font-mono text-xs font-medium text-primary">
          {row.original.registration_no}
        </span>
      ),
    },
    {
      accessorKey: "last_name",
      header: "SURNAME",
      cell: ({ row }) => (
        <span className="text-sm font-medium text-foreground">
          <DisplayValue value={row.original.last_name || row.original.name} />
        </span>
      ),
    },
    {
      accessorKey: "first_name",
      header: "FIRST NAME",
      cell: ({ row }) => (
        <span className="text-sm">
          <DisplayValue value={row.original.first_name} />
        </span>
      ),
    },
    {
      accessorKey: "street",
      header: "STREET",
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          <DisplayValue value={row.original.street} />
        </span>
      ),
    },
    {
      accessorKey: "house_number",
      header: "#",
      cell: ({ row }) => (
        <span className="font-mono text-xs text-muted-foreground">
          <DisplayValue value={row.original.house_number} />
        </span>
      ),
    },
    {
      accessorKey: "blk",
      header: "Blk",
      cell: ({ row }) => (
        <span className="font-mono text-xs text-muted-foreground">
          <DisplayValue value={row.original.blk} />
        </span>
      ),
    },
    {
      accessorKey: "lot",
      header: "Lot",
      cell: ({ row }) => (
        <span className="font-mono text-xs text-muted-foreground">
          <DisplayValue value={row.original.lot} />
        </span>
      ),
    },
    {
      accessorKey: "collection_status",
      header: "PAYMENT STATUS",
      cell: ({ row }) => {
        const status = row.original.collection_status
        if (status === "Not Paid") {
          return (
            <Badge variant="destructive">
              <AlertCircle />
              Not Paid
            </Badge>
          )
        }
        if (status === "Pending Approval") {
          return (
            <Badge variant="secondary">
              <Clock />
              Pending (Admin Approval)
            </Badge>
          )
        }
        return (
          <Badge variant="default">
            <CheckCircle2 />
            Paid
          </Badge>
        )
      },
    },
    {
      id: "visit_status",
      accessorFn: (row) => row.visit_status,
      header: "COLLECTOR STATUS",
      cell: ({ row }) => {
        const record = row.original
        const last = record.collector_status
        return (
          <div className="flex max-w-56 flex-col gap-1 text-xs">
            <div className="flex flex-wrap items-center gap-1">
              <CollectorStatusPill status={record.visit_status} />
              {record.overdue_months.length ? (
                <span className="font-semibold text-red-700 dark:text-red-300">
                  {record.overdue_months.length} mo overdue
                </span>
              ) : null}
            </div>
            {record.visit_status_manual && last?.notes ? (
              <span className="line-clamp-2 text-muted-foreground">
                “{last.notes}”
              </span>
            ) : null}
            {record.visit_status_manual && last ? (
              <span className="text-[10px] text-muted-foreground opacity-70">
                {last.updated_by_name} · {formatFullDate(last.updated_at, true)}
              </span>
            ) : null}
          </div>
        )
      },
    },
    {
      id: "latest_payment",
      header: "LATEST RECORD",
      cell: ({ row }) => {
        const latest = row.original.latest_payment
        if (!latest) {
          return (
            <span className="text-xs text-muted-foreground">
              No payments yet
            </span>
          )
        }
        return (
          <div className="flex flex-col text-xs">
            <span className="font-mono font-medium text-foreground">
              OR #{latest.reference_no} • PHP{" "}
              {Number(latest.amount || 0).toLocaleString()}
            </span>
            <span className="text-muted-foreground">
              {latest.applicable_period ||
                formatRemittanceDate(latest.paid_at, latest.created_at)}
            </span>
          </div>
        )
      },
    },
    {
      id: "actions",
      header: "Actions",
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => {
        const record = row.original
        return (
          <div onClick={(e) => e.stopPropagation()}>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Actions for ${record.registration_no}`}
                >
                  <MoreHorizontal className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-full">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="text-muted-foreground">
                    Menu
                  </DropdownMenuLabel>
                  <DropdownMenuItem
                    onClick={() => {
                      setPaymentModalResidenceId(record.id)
                      setShowCreatePaymentAside(false)
                    }}
                  >
                    <Eye /> View payment history
                  </DropdownMenuItem>
                  {permissions.canAdd && (
                    <DropdownMenuItem
                      onClick={() => {
                        setPaymentModalResidenceId(record.id)
                        setShowCreatePaymentAside(true)
                      }}
                    >
                      <CreditCard /> Payment record (Pending)
                    </DropdownMenuItem>
                  )}
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )
      },
    },
  ]

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              Unpaid Residences
            </CardTitle>
            <CardAction>
              <AlertCircle className="size-4 text-destructive" />
            </CardAction>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-destructive">
              {unpaidRows.length}
            </p>
            <CardDescription className="mt-1 text-xs">
              {periodFilter === "all"
                ? "Residences with no paid dues recorded"
                : `No paid record for ${periodFilter}`}
            </CardDescription>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              Pending Approval
            </CardTitle>
            <CardAction>
              <Clock className="size-4 text-muted-foreground" />
            </CardAction>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{pendingRows.length}</p>
            <CardDescription className="mt-1 text-xs">
              Collected payments awaiting Admin approval
            </CardDescription>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              Paid Residences
            </CardTitle>
            <CardAction>
              <CheckCircle2 className="size-4 text-primary" />
            </CardAction>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-primary">{paidRows.length}</p>
            <CardDescription className="mt-1 text-xs">
              Verified paid residences
            </CardDescription>
          </CardContent>
        </Card>
      </div>

      {/* Period Filter Bar */}
      <div className="flex flex-wrap items-end justify-between gap-3 rounded-xl border border-border/80 bg-muted/20 p-3.5">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <Filter className="size-3.5" />
            Check Dues Period
          </div>

          <div className="grid gap-1">
            <Label className="text-[11px] text-muted-foreground">
              Applicable Month / Period
            </Label>
            <select
              value={periodFilter}
              onChange={(e) => setPeriodFilter(e.target.value)}
              className="h-8 rounded-lg border border-input bg-background px-2.5 text-xs outline-none focus-visible:border-ring"
            >
              <option value="all">All Periods (Any Payment)</option>
              {PERMISSION_ACTION_MONTHS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          {periodFilter !== "all" ? (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => setPeriodFilter("all")}
            >
              Reset Period
            </Button>
          ) : null}
        </div>

        <Badge variant="outline" className="text-xs">
          Collector records are submitted as Pending for Admin approval
        </Badge>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 bg-muted/60 p-1">
          <TabsTrigger value="unpaid" className="gap-1.5 text-xs sm:text-sm">
            Not Paid
            <Badge
              variant="secondary"
              className="h-5 px-1.5 text-[10px] font-semibold"
            >
              {unpaidRows.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="pending" className="gap-1.5 text-xs sm:text-sm">
            Pending Approval
            <Badge
              variant="secondary"
              className="h-5 px-1.5 text-[10px] font-semibold"
            >
              {pendingRows.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="paid" className="gap-1.5 text-xs sm:text-sm">
            Paid
            <Badge
              variant="secondary"
              className="h-5 px-1.5 text-[10px] font-semibold"
            >
              {paidRows.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="all" className="gap-1.5 text-xs sm:text-sm">
            All Residences
            <Badge
              variant="secondary"
              className="h-5 px-1.5 text-[10px] font-semibold"
            >
              {rows.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="overdue" className="gap-1.5 text-xs sm:text-sm">
            Overdue
            <Badge
              variant="secondary"
              className="h-5 px-1.5 text-[10px] font-semibold"
            >
              {overdueRows.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="updates" className="gap-1.5 text-xs sm:text-sm">
            Collector Updates
            <Badge
              variant="secondary"
              className="h-5 px-1.5 text-[10px] font-semibold"
            >
              {collectorUpdates.length}
            </Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overdue" className="mt-4">
          <p className="mb-2 text-xs text-muted-foreground">
            Residences with unpaid dues for months before {currentMonth}.
          </p>
          <DataTable
            columns={columns}
            data={overdueRows}
            onRowClick={(row) => {
              setPaymentModalResidenceId(row.id)
              setShowCreatePaymentAside(permissions.canAdd)
            }}
          />
        </TabsContent>

        <TabsContent value="updates" className="mt-4">
          {collectorUpdates.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border/80 p-8 text-center text-sm text-muted-foreground">
              No status updates from collectors yet.
            </div>
          ) : (
            <div className="space-y-2">
              {collectorUpdates.slice(0, 200).map((log) => (
                <button
                  key={`${log.residence.id}:${log.id}`}
                  type="button"
                  onClick={() => {
                    setPaymentModalResidenceId(log.residence.id)
                    setShowCreatePaymentAside(false)
                  }}
                  className="flex w-full flex-col gap-1 rounded-xl border border-border/80 bg-background p-3 text-left text-sm transition-colors hover:bg-muted/40"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-foreground">
                        {log.residence.name}
                      </span>
                      <span className="font-mono text-xs text-muted-foreground">
                        {log.residence.registration_no}
                      </span>
                      <CollectorStatusPill status={log.status} />
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {formatFullDate(log.updated_at, true)}
                    </span>
                  </div>
                  {log.notes ? (
                    <p className="text-xs text-foreground">“{log.notes}”</p>
                  ) : null}
                  <p className="text-[11px] text-muted-foreground">
                    By {log.updated_by_name}
                    {log.month ? ` · for ${log.month}` : ""}
                    {log.previous_status
                      ? ` · was ${log.previous_status}`
                      : ""}
                  </p>
                </button>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="unpaid" className="mt-4">
          <DataTable
            columns={columns}
            data={unpaidRows}
            onRowClick={(row) => {
              setPaymentModalResidenceId(row.id)
              setShowCreatePaymentAside(permissions.canAdd)
            }}
          />
        </TabsContent>

        <TabsContent value="pending" className="mt-4">
          <DataTable
            columns={columns}
            data={pendingRows}
            onRowClick={(row) => {
              setPaymentModalResidenceId(row.id)
              setShowCreatePaymentAside(permissions.canAdd)
            }}
          />
        </TabsContent>

        <TabsContent value="paid" className="mt-4">
          <DataTable
            columns={columns}
            data={paidRows}
            onRowClick={(row) => {
              setPaymentModalResidenceId(row.id)
              setShowCreatePaymentAside(false)
            }}
          />
        </TabsContent>

        <TabsContent value="all" className="mt-4">
          <DataTable
            columns={columns}
            data={rows}
            onRowClick={(row) => {
              setPaymentModalResidenceId(row.id)
              setShowCreatePaymentAside(permissions.canAdd)
            }}
          />
        </TabsContent>
      </Tabs>

      {/* Payment Record History + Create Payment Aside Dialog */}
      <Dialog
        open={Boolean(paymentModalResidence)}
        onOpenChange={(open) => {
          if (!open) {
            setPaymentModalResidenceId(null)
            setShowCreatePaymentAside(false)
          }
        }}
      >
        <DialogContent
          className={
            showCreatePaymentAside
              ? "sm:max-w-4xl max-h-[90vh] overflow-y-auto"
              : "sm:max-w-2xl max-h-[90vh] overflow-y-auto"
          }
        >
          <DialogHeader>
            <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
              <div>
                <DialogTitle className="flex items-center gap-2">
                  <CreditCard className="size-4 text-primary" />
                  Payment Record — {paymentModalResidence?.name}
                </DialogTitle>
                <DialogDescription>
                  DHSUD-NCR Reg. No. {paymentModalResidence?.registration_no} •{" "}
                  {[
                    paymentModalResidence?.house_number
                      ? `#${paymentModalResidence.house_number}`
                      : "",
                    paymentModalResidence?.street,
                    paymentModalResidence?.blk
                      ? `Blk ${paymentModalResidence.blk}`
                      : "",
                    paymentModalResidence?.lot
                      ? `Lot ${paymentModalResidence.lot}`
                      : "",
                    paymentModalResidence?.subdivision,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </DialogDescription>
              </div>
              {permissions.canAdd ? (
                <Button
                  type="button"
                  size="sm"
                  variant={showCreatePaymentAside ? "outline" : "default"}
                  onClick={() => setShowCreatePaymentAside((prev) => !prev)}
                >
                  <CirclePlus className="mr-1.5 size-4" />
                  {showCreatePaymentAside ? "Hide Form" : "Create payment"}
                </Button>
              ) : null}
            </div>
          </DialogHeader>

          {paymentModalResidence ? (
            <div
              className={
                showCreatePaymentAside
                  ? "grid gap-5 lg:grid-cols-[1.2fr_1fr]"
                  : "space-y-4"
              }
            >
              {/* Payment History */}
              <div className="space-y-3">
                <CollectorStatusHistory
                  residence={paymentModalResidence}
                  currentMonth={currentMonth}
                />
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    History of Payments (
                    {paymentModalResidence.payments?.length ?? 0})
                  </p>
                  <Badge variant="outline">
                    Paid Total: PHP{" "}
                    {(paymentModalResidence.payments ?? [])
                      .filter((p) => p.status === "Paid")
                      .reduce((acc, item) => acc + (item.amount || 0), 0)
                      .toLocaleString()}
                  </Badge>
                </div>

                {!paymentModalResidence.payments ||
                paymentModalResidence.payments.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border/80 p-8 text-center text-sm text-muted-foreground">
                    No payment records found for this residence.
                  </div>
                ) : (
                  <div className="max-h-[52vh] space-y-2.5 overflow-y-auto pr-1">
                    {paymentModalResidence.payments.map((payment) => (
                      <div
                        key={payment.id}
                        className="rounded-xl border border-border/80 bg-background p-3.5 text-sm"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-foreground">
                              PHP {Number(payment.amount || 0).toLocaleString()}
                            </span>
                            <Badge
                              variant={
                                payment.status === "Paid"
                                  ? "default"
                                  : payment.status === "Pending"
                                    ? "outline"
                                    : "destructive"
                              }
                            >
                              {payment.status}
                            </Badge>
                            <span className="font-mono text-xs text-muted-foreground">
                              OR#: {payment.reference_no}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">
                              {formatRemittanceDate(
                                payment.paid_at,
                                payment.created_at
                              )}
                            </span>
                            {permissions.canEdit ? (
                              <Button
                                type="button"
                                size="xs"
                                variant="outline"
                                onClick={() =>
                                  setEditingPayment({
                                    residenceId: paymentModalResidence.id,
                                    payment,
                                  })
                                }
                              >
                                <Pencil className="mr-1 size-3" />
                                Edit
                              </Button>
                            ) : null}
                          </div>
                        </div>
                        {payment.applicable_period ? (
                          <div className="mt-1">
                            <Badge variant="secondary" className="text-[11px]">
                              Applicable Period: {payment.applicable_period}
                            </Badge>
                          </div>
                        ) : null}
                        <p className="mt-1 text-xs text-muted-foreground">
                          Description:{" "}
                          <DisplayValue value={payment.description} />
                        </p>
                        {payment.notes ? (
                          <p className="mt-1 text-xs font-medium text-amber-600 dark:text-amber-400">
                            Notes: {payment.notes}
                          </p>
                        ) : null}
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          Prepared by:{" "}
                          <DisplayValue value={payment.added_by} />
                        </p>
                        <PaymentLogsList payment={payment} />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Create Payment Aside */}
              {showCreatePaymentAside && permissions.canAdd ? (
                <aside className="rounded-xl border border-border/80 bg-muted/20 p-4">
                  <div className="mb-3 border-b border-border/60 pb-2.5">
                    <h4 className="text-sm font-semibold text-foreground">
                      Record Payment (Collector)
                    </h4>
                    <p className="text-xs text-muted-foreground">
                      OR # is generated automatically. Status is set to Pending
                      for Admin approval.
                    </p>
                  </div>
                  <CreatePaymentForm
                    residenceId={paymentModalResidence.id}
                    currentRole={currentRole}
                    onCreated={() => {
                      router.refresh()
                    }}
                  />
                </aside>
              ) : null}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {editingPayment ? (
        <EditPaymentDialog
          residenceId={editingPayment.residenceId}
          payment={editingPayment.payment}
          currentRole={currentRole}
          onClose={() => setEditingPayment(null)}
          onSaved={() => {
            setEditingPayment(null)
            router.refresh()
          }}
        />
      ) : null}
    </div>
  )
}
