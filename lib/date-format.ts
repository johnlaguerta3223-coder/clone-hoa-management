export function formatFullDate(value: string | number | Date, includeTime = false) {
  if (value === "") return ""
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Manila",
    month: "long",
    day: "numeric",
    year: "numeric",
    ...(includeTime
      ? { hour: "numeric" as const, minute: "2-digit" as const, hour12: true }
      : {}),
  }).format(date)
}

export function formatDateField(key: string, value: unknown) {
  if (value == null || value === "") return value
  if (typeof value !== "string" && typeof value !== "number") return value
  if (key === "birthday") return formatFullDate(value)
  if (["occurred_at", "created_at", "updated_at"].includes(key)) {
    return formatFullDate(value, true)
  }
  return value
}
