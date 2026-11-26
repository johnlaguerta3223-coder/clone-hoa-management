import {
  BILLING_MONTHS,
  MONTH_NAMES,
  monthsCoveredByPayment,
  sortMonths,
} from "@/lib/payment-months"

/** Visit / collection statuses a collector can assign to a residence. */
export const COLLECTOR_STATUSES = [
  {
    value: "Paid",
    description: "Payment successfully collected for this month.",
  },
  {
    value: "Not Home",
    description: "Resident was not at home during collection.",
  },
  {
    value: "For Follow-up",
    description: "Collector needs to revisit the residence.",
  },
  {
    value: "No Response",
    description: "No one responded when the collector visited.",
  },
  { value: "Unpaid", description: "Payment has not yet been collected." },
  {
    value: "Partially Paid",
    description: "Only partial payment was received.",
  },
  { value: "Overdue", description: "Payment is past its due date." },
  { value: "Refused to Pay", description: "Resident declined to make payment." },
  {
    value: "Moved Out",
    description: "Resident no longer occupies the property.",
  },
] as const

export type CollectorStatus = (typeof COLLECTOR_STATUSES)[number]["value"]

export const COLLECTOR_STATUS_VALUES = COLLECTOR_STATUSES.map(
  (item) => item.value
) as [CollectorStatus, ...CollectorStatus[]]

/** Statuses that stay in effect even after the month they were set in. */
const PERSISTENT_STATUSES: readonly CollectorStatus[] = ["Moved Out"]

export type CollectorStatusRecord = {
  status: CollectorStatus
  notes: string
  /** Billing month (e.g. "November 2026") the status was recorded for. */
  month: string
  updated_at: number
  updated_by_id: string
  updated_by_name: string
  /** True when set automatically by the system (e.g. after a terminal payment). */
  auto?: boolean
}

export type CollectorStatusLog = CollectorStatusRecord & {
  id: string
  previous_status?: CollectorStatus | ""
}

export function isCollectorStatus(value: unknown): value is CollectorStatus {
  return (
    typeof value === "string" &&
    (COLLECTOR_STATUS_VALUES as readonly string[]).includes(value)
  )
}

export function collectorStatusDescription(status: CollectorStatus) {
  return COLLECTOR_STATUSES.find((item) => item.value === status)?.description
}

export function parseCollectorStatusRecord(
  raw: unknown
): CollectorStatusRecord | null {
  if (!raw || typeof raw !== "object") return null
  const item = raw as Record<string, unknown>
  if (!isCollectorStatus(item.status)) return null
  return {
    status: item.status,
    notes: String(item.notes ?? "").trim(),
    month: String(item.month ?? "").trim(),
    updated_at: Number(item.updated_at ?? 0) || 0,
    updated_by_id: String(item.updated_by_id ?? "").trim(),
    updated_by_name: String(item.updated_by_name ?? "").trim() || "Collector",
    auto: item.auto === true ? true : undefined,
  }
}

export function parseCollectorStatusLogs(raw: unknown): CollectorStatusLog[] {
  if (!raw || typeof raw !== "object") return []
  return Object.entries(raw as Record<string, unknown>)
    .flatMap(([id, value]) => {
      const record = parseCollectorStatusRecord(value)
      if (!record) return []
      const prev = (value as Record<string, unknown>).previous_status
      return [
        {
          ...record,
          id,
          previous_status: isCollectorStatus(prev) ? prev : "",
        } satisfies CollectorStatusLog,
      ]
    })
    .sort((a, b) => b.updated_at - a.updated_at)
}

/** Current billing month label in Manila time, e.g. "November 2026". */
export function currentBillingMonthLabel(date = new Date()) {
  try {
    return date.toLocaleDateString("en-US", {
      timeZone: "Asia/Manila",
      month: "long",
      year: "numeric",
    })
  } catch {
    return `${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`
  }
}

function monthOrdinal(label: string) {
  const [name, year] = label.split(" ")
  const monthIdx = MONTH_NAMES.indexOf(name as (typeof MONTH_NAMES)[number])
  const yearNum = Number(year)
  if (monthIdx < 0 || !Number.isFinite(yearNum)) return NaN
  return yearNum * 12 + monthIdx
}

function previousMonthLabel(label: string) {
  const ordinal = monthOrdinal(label)
  if (!Number.isFinite(ordinal)) return ""
  const prev = ordinal - 1
  return `${MONTH_NAMES[prev % 12]} ${Math.floor(prev / 12)}`
}

type PaymentLike = Parameters<typeof monthsCoveredByPayment>[0] & {
  status?: string
}

export type ResidenceDuesSummary = {
  current_month: string
  previous_month: string
  paid_months: string[]
  pending_months: string[]
  /** Billing months before the current month that are neither paid nor pending. */
  overdue_months: string[]
  previous_month_unpaid: boolean
  current_month_paid: boolean
  current_month_pending: boolean
}

/** Works out paid / pending / overdue months for a residence. */
export function summarizeResidenceDues(
  payments: PaymentLike[],
  currentMonth = currentBillingMonthLabel()
): ResidenceDuesSummary {
  const paid = new Set<string>()
  const pending = new Set<string>()
  for (const payment of payments) {
    const target = payment.status === "Paid" ? paid : pending
    for (const month of monthsCoveredByPayment(payment)) target.add(month)
  }
  for (const month of paid) pending.delete(month)

  const currentOrdinal = monthOrdinal(currentMonth)
  const previousMonth = previousMonthLabel(currentMonth)
  const overdue = BILLING_MONTHS.filter(
    (month) =>
      monthOrdinal(month) < currentOrdinal &&
      !paid.has(month) &&
      !pending.has(month)
  )

  return {
    current_month: currentMonth,
    previous_month: previousMonth,
    paid_months: sortMonths([...paid]),
    pending_months: sortMonths([...pending]),
    overdue_months: overdue,
    previous_month_unpaid:
      BILLING_MONTHS.includes(previousMonth) && overdue.includes(previousMonth),
    current_month_paid: paid.has(currentMonth),
    current_month_pending: pending.has(currentMonth),
  }
}

/** Status computed from the payment records alone. */
export function deriveCollectorStatus(
  dues: ResidenceDuesSummary
): CollectorStatus {
  if (dues.overdue_months.length > 0) return "Overdue"
  if (dues.current_month_paid) return "Paid"
  return "Unpaid"
}

/**
 * Status to display: the collector's status when it was set for the current
 * month (or is persistent like "Moved Out"), otherwise the derived status.
 */
export function effectiveCollectorStatus(
  record: CollectorStatusRecord | null | undefined,
  dues: ResidenceDuesSummary
): { status: CollectorStatus; manual: boolean } {
  if (
    record &&
    (record.month === dues.current_month ||
      PERSISTENT_STATUSES.includes(record.status))
  ) {
    return { status: record.status, manual: true }
  }
  return { status: deriveCollectorStatus(dues), manual: false }
}

/** Tailwind classes for status badges. */
export const COLLECTOR_STATUS_BADGE_CLASS: Record<CollectorStatus, string> = {
  Paid: "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300",
  "Not Home":
    "border-sky-300 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300",
  "For Follow-up":
    "border-violet-300 bg-violet-50 text-violet-700 dark:border-violet-800 dark:bg-violet-950/40 dark:text-violet-300",
  "No Response":
    "border-slate-300 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300",
  Unpaid:
    "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
  "Partially Paid":
    "border-teal-300 bg-teal-50 text-teal-700 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-300",
  Overdue:
    "border-red-300 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300",
  "Refused to Pay":
    "border-rose-400 bg-rose-100 text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300",
  "Moved Out":
    "border-zinc-300 bg-zinc-100 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900/60 dark:text-zinc-400",
}
