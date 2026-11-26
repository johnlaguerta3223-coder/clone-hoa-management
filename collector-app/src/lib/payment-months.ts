export const BILLING_MONTHS = [
  "January 2025",
  "February 2025",
  "March 2025",
  "April 2025",
  "May 2025",
  "June 2025",
  "July 2025",
  "August 2025",
  "September 2025",
  "October 2025",
  "November 2025",
  "December 2025",
  "January 2026",
  "February 2026",
  "March 2026",
  "April 2026",
  "May 2026",
  "June 2026",
  "July 2026",
  "August 2026",
  "September 2026",
  "October 2026",
  "November 2026",
  "December 2026",
] as const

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

export function sortMonths(months: string[]): string[] {
  return [...months].sort(
    (a, b) =>
      (BILLING_MONTHS as readonly string[]).indexOf(a) -
      (BILLING_MONTHS as readonly string[]).indexOf(b)
  )
}

export const PROMO_MONTHS_REQUIRED = 12
export const PROMO_FREE_MONTHS = 2

export type PaymentPromoBreakdown = {
  monthCount: number
  monthlyRate: number
  subtotal: number
  promoYears: string[]
  promoFreeMonths: number
  discount: number
  totalDue: number
  hasPromo: boolean
}

export function calculatePaymentPromo(
  months: string[],
  monthlyRate = 150
): PaymentPromoBreakdown {
  const uniqueValid = sortMonths(
    Array.from(new Set(months)).filter((m) =>
      (BILLING_MONTHS as readonly string[]).includes(m)
    )
  )
  const yearCounts = new Map<string, number>()
  for (const label of uniqueValid) {
    const year = label.split(" ")[1]
    if (!year) continue
    yearCounts.set(year, (yearCounts.get(year) ?? 0) + 1)
  }

  const promoYears = Array.from(yearCounts.entries())
    .filter(([, count]) => count === PROMO_MONTHS_REQUIRED)
    .map(([year]) => year)

  const subtotal = uniqueValid.length * monthlyRate
  const promoFreeMonths = promoYears.length * PROMO_FREE_MONTHS
  const discount = promoFreeMonths * monthlyRate
  const totalDue = Math.max(0, subtotal - discount)

  return {
    monthCount: uniqueValid.length,
    monthlyRate,
    subtotal,
    promoYears,
    promoFreeMonths,
    discount,
    totalDue,
    hasPromo: discount > 0,
  }
}

export function resolvePaymentReceiptBreakdown(data: {
  months: string[]
  amount: number
  subtotal?: number
  discount?: number
  promo_free_months?: number
}) {
  const fallback = calculatePaymentPromo(data.months)
  const subtotal =
    typeof data.subtotal === "number" ? data.subtotal : fallback.subtotal
  const discount =
    typeof data.discount === "number" ? data.discount : fallback.discount
  const promoFreeMonths =
    typeof data.promo_free_months === "number"
      ? data.promo_free_months
      : fallback.promoFreeMonths
  const perMonth = data.months.length
    ? (subtotal > 0 ? subtotal : data.amount) / data.months.length
    : 0

  return { subtotal, discount, promoFreeMonths, perMonth }
}

export function formatMonthsLabel(months: string[]): string {
  const sorted = sortMonths(months)
  if (!sorted.length) return ""
  if (sorted.length === 1) return sorted[0]

  const all = BILLING_MONTHS as readonly string[]
  const indexes = sorted.map((m) => all.indexOf(m))
  const contiguous = indexes.every(
    (idx, i) => i === 0 || idx === indexes[i - 1] + 1
  )
  const short = (label: string) => {
    const [month, year] = label.split(" ")
    return `${month.slice(0, 3)} ${year}`
  }
  if (contiguous) {
    return `${short(sorted[0])} – ${short(sorted[sorted.length - 1])}`
  }
  return sorted.map(short).join(", ")
}
