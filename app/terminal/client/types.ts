import type {
  CollectorStatus,
  CollectorStatusRecord,
} from "@/lib/collector-status"
import { BILLING_YEARS } from "@/lib/payment-months"

export const MONTHLY_DUES_RATE = 150

export type TerminalResidence = {
  id: string
  registration_no: string
  name: string
  street: string
  house_number: string
  blk: string
  lot: string
  subdivision: string
  barangay: string
  active: boolean
  paid_months: string[]
  pending_months: string[]
  /** Previous billing months that are still unpaid. */
  overdue_months: string[]
  previous_month: string
  previous_month_unpaid: boolean
  /** Latest status recorded by a collector (may be from an earlier month). */
  collector_status: CollectorStatusRecord | null
  /** Status shown for the current month. */
  status: CollectorStatus
  status_is_manual: boolean
}

export type StreetSummary = {
  name: string
  total: number
  unpaid: number
}

export function normalizeStreet(street?: string) {
  return (street ?? "").trim() || "Unassigned Street"
}

export function residenceAddress(res: TerminalResidence) {
  return [
    res.house_number ? `#${res.house_number}` : "",
    res.street,
    res.blk ? `Blk ${res.blk}` : "",
    res.lot ? `Lot ${res.lot}` : "",
  ]
    .filter(Boolean)
    .join(", ")
}

export function currentBillingYear() {
  try {
    const year = new Date().toLocaleDateString("en-US", {
      timeZone: "Asia/Manila",
      year: "numeric",
    })
    return BILLING_YEARS.includes(year)
      ? year
      : BILLING_YEARS[BILLING_YEARS.length - 1]
  } catch {
    return String(new Date().getFullYear())
  }
}

export function formatCurrency(value: number, currency = "PHP"): string {
  const trimmed = currency.trim().toUpperCase()
  const validCurrency = /^[A-Z]{3}$/.test(trimmed) ? trimmed : "PHP"

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: validCurrency,
    currencyDisplay: "code",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}
