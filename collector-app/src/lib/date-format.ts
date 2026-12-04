export function formatFullDate(
  value: string | number | Date,
  includeTime = false
): string {
  if (value === "") return ""
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Manila",
      month: "long",
      day: "numeric",
      year: "numeric",
      ...(includeTime
        ? { hour: "numeric" as const, minute: "2-digit" as const, hour12: true }
        : {}),
    }).format(date)
  } catch {
    return includeTime ? date.toLocaleString() : date.toDateString()
  }
}

export function formatManilaDate(date: Date): string {
  try {
    return date.toLocaleDateString("en-PH", {
      timeZone: "Asia/Manila",
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    })
  } catch {
    return date.toDateString()
  }
}

export function formatManilaTime(date: Date): string {
  try {
    return date.toLocaleTimeString("en-PH", {
      timeZone: "Asia/Manila",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
  } catch {
    return date.toTimeString().split(" ")[0]
  }
}

export function formatManilaDateShort(date: Date): string {
  try {
    return date.toLocaleDateString("en-US", {
      timeZone: "Asia/Manila",
      year: "numeric",
      month: "short",
      day: "2-digit",
    })
  } catch {
    return date.toDateString()
  }
}

export function formatManilaDateWithTime(date: Date): string {
  try {
    const datePart = formatManilaDateShort(date)
    const timePart = date.toLocaleTimeString("en-US", {
      timeZone: "Asia/Manila",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    })
    return `${datePart} ${timePart}`
  } catch {
    return date.toLocaleString()
  }
}

export function formatManilaDateTime(date: Date): string {
  try {
    return date.toLocaleString("en-PH", {
      timeZone: "Asia/Manila",
    })
  } catch {
    return date.toLocaleString()
  }
}
