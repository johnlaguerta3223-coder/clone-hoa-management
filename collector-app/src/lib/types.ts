import type {
  CollectorStatus,
  CollectorStatusRecord,
} from "./collector-status"
import { BILLING_YEARS } from "./payment-months"

export const MONTHLY_DUES_RATE = 150

export type SystemSettings = {
  system_name: string
  sub_name: string
  association_name: string
  address: string
  printer_type: "browser" | "escpos_bluetooth" | "escpos_usb" | "escpos_network"
  printer_target?: string
  printer_paper_width: "58mm" | "80mm"
  auto_direct_print: boolean
  currency_symbol: string
}

export const DEFAULT_SYSTEM_SETTINGS: SystemSettings = {
  system_name: "UHVHAI",
  sub_name: "United Homeowners of Vista Verde",
  association_name: "Executive Village Association Inc.",
  address: "Barangay 173, Caloocan City",
  printer_type: "browser",
  printer_target: "",
  printer_paper_width: "58mm",
  auto_direct_print: true,
  currency_symbol: "PHP",
}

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
  ownership?: string
  active: boolean
  paid_months: string[]
  pending_months: string[]
  overdue_months: string[]
  previous_month: string
  previous_month_unpaid: boolean
  collector_status: CollectorStatusRecord | null
  status: CollectorStatus
  status_is_manual: boolean
}

export type StreetSummary = {
  name: string
  total: number
  unpaid: number
}

export type ResidenceOption = {
  value: string
  label: string
  disabled: boolean
}

export type TerminalReceiptData = {
  payment_id?: string
  reference_no: string
  applicable_period: string
  months: string[]
  amount: number
  subtotal?: number
  discount?: number
  promo_free_months?: number
  amount_received?: number
  change?: number
  paid_at: string
  created_at: number
  status: "Paid"
  channel?: string
  standing?: string
  good_standing?: boolean
  collector_name: string
  notes: string
  residence: {
    name: string
    registration_no: string
    address: string
    stub_address?: string
    ownership?: string
  }
}

export type TerminalBootstrapData = {
  residences: TerminalResidence[]
  currentMonth: string
  collectorName: string
  collectorEmail: string
  systemSettings: SystemSettings
}

export function normalizeStreet(street?: string): string {
  return (street ?? "").trim() || "Unassigned Street"
}

export function residenceAddress(res: TerminalResidence): string {
  return [
    res.house_number ? `#${res.house_number}` : "",
    res.street,
    res.blk ? `Blk ${res.blk}` : "",
    res.lot ? `Lot ${res.lot}` : "",
  ]
    .filter(Boolean)
    .join(", ")
}

export function compactResidenceAddress(res: TerminalResidence): string {
  const houseStreet = [
    res.house_number ? `#${res.house_number}` : "",
    res.street,
  ]
    .filter(Boolean)
    .join(" ")
  const blkLot = [
    res.blk ? `B${res.blk}` : "",
    res.lot ? `L${res.lot}` : "",
  ]
    .filter(Boolean)
    .join(" ")
  return [houseStreet, blkLot].filter(Boolean).join(", ")
}

export function stubResidenceAddress(res: TerminalResidence): string {
  const blkLot = [
    res.blk ? `B${res.blk}` : "",
    res.lot ? `L${res.lot}` : "",
  ]
    .filter(Boolean)
    .join(" ")
  return [blkLot, res.street].filter(Boolean).join(" ") || compactResidenceAddress(res)
}

export function currentBillingYear(): string {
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
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: validCurrency,
      currencyDisplay: "code",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value)
  } catch {
    return `${validCurrency} ${value.toFixed(2)}`
  }
}

export function formatReceiptCurrencyLabel(
  value: number,
  symbol = "PHP"
): string {
  const trimmed = symbol.trim()
  const normalized = trimmed && /^[\x20-\x7E]+$/.test(trimmed) ? trimmed : "PHP"
  const prefix = /^[A-Za-z]+$/.test(normalized) ? `${normalized} ` : normalized
  try {
    return `${prefix}${value.toLocaleString("en-PH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`
  } catch {
    return `${prefix}${value.toFixed(2)}`
  }
}
