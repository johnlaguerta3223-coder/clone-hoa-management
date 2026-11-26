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

export type CollectorStatusRecord = {
  status: CollectorStatus
  notes: string
  month: string
  updated_at: number
  updated_by_id: string
  updated_by_name: string
  auto?: boolean
}

export function collectorStatusDescription(status: CollectorStatus): string {
  return (
    COLLECTOR_STATUSES.find((item) => item.value === status)?.description ?? ""
  )
}

export const COLLECTOR_STATUS_STYLE: Record<
  CollectorStatus,
  { bg: string; border: string; text: string }
> = {
  Paid: { bg: "#ecfdf5", border: "#6ee7b7", text: "#047857" },
  "Not Home": { bg: "#f0f9ff", border: "#7dd3fc", text: "#0369a1" },
  "For Follow-up": { bg: "#f5f3ff", border: "#c4b5fd", text: "#6d28d9" },
  "No Response": { bg: "#f8fafc", border: "#cbd5e1", text: "#334155" },
  Unpaid: { bg: "#fffbeb", border: "#fcd34d", text: "#92400e" },
  "Partially Paid": { bg: "#f0fdfa", border: "#5eead4", text: "#0f766e" },
  Overdue: { bg: "#fef2f2", border: "#fca5a5", text: "#b91c1c" },
  "Refused to Pay": { bg: "#ffe4e6", border: "#fda4af", text: "#9f1239" },
  "Moved Out": { bg: "#f4f4f5", border: "#d4d4d8", text: "#52525b" },
}
