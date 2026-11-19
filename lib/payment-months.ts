import { PERMISSION_ACTION_MONTHS } from "@/lib/workspace"

/** Billing months available for monthly dues (e.g. "January 2025"). */
export const BILLING_MONTHS = PERMISSION_ACTION_MONTHS as readonly string[]

export const BILLING_YEARS = Array.from(
  new Set(BILLING_MONTHS.map((label) => label.split(" ")[1]))
)

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const

type PaymentLike = {
  applicable_period?: string
  period_from?: string
  period_to?: string
  months?: string[]
}

/** Returns every billing month label covered by a payment record. */
export function monthsCoveredByPayment(payment: PaymentLike): string[] {
  if (payment.months?.length) {
    return payment.months.filter((m) => BILLING_MONTHS.includes(m))
  }

  const fromIdx = payment.period_from
    ? BILLING_MONTHS.indexOf(payment.period_from)
    : -1
  const toIdx = payment.period_to ? BILLING_MONTHS.indexOf(payment.period_to) : -1
  if (fromIdx >= 0 && toIdx >= 0) {
    const start = Math.min(fromIdx, toIdx)
    const end = Math.max(fromIdx, toIdx)
    return BILLING_MONTHS.slice(start, end + 1)
  }
  if (fromIdx >= 0) return [BILLING_MONTHS[fromIdx]]

  const period = (payment.applicable_period ?? "").toLowerCase()
  if (!period) return []
  return BILLING_MONTHS.filter((m) => period.includes(m.toLowerCase()))
}

/** Sorts month labels chronologically. */
export function sortMonths(months: string[]) {
  return [...months].sort(
    (a, b) => BILLING_MONTHS.indexOf(a) - BILLING_MONTHS.indexOf(b)
  )
}

/** Builds a compact label, e.g. "Jan 2026 – Mar 2026" or "Jan, Mar 2026". */
export function formatMonthsLabel(months: string[]) {
  const sorted = sortMonths(months)
  if (!sorted.length) return ""
  if (sorted.length === 1) return sorted[0]

  const indexes = sorted.map((m) => BILLING_MONTHS.indexOf(m))
  const contiguous = indexes.every((idx, i) => i === 0 || idx === indexes[i - 1] + 1)
  const short = (label: string) => {
    const [month, year] = label.split(" ")
    return `${month.slice(0, 3)} ${year}`
  }
  if (contiguous) return `${short(sorted[0])} – ${short(sorted[sorted.length - 1])}`
  return sorted.map(short).join(", ")
}
