import type { SystemSettings } from "@/lib/system-settings"
import type { TerminalReceiptData } from "@/components/terminal/terminal-receipt"

/**
 * Builds formatted text representation of receipt for 58mm (32 characters wide) or 80mm (48 characters wide) thermal paper.
 */
export function buildReceiptText(
  data: TerminalReceiptData,
  settings?: SystemSettings
): string {
  const width = settings?.printer_paper_width === "80mm" ? 42 : 32
  const div = "-".repeat(width)
  const symbol = settings?.currency_symbol || "PHP "

  const padBoth = (text: string) => {
    if (text.length >= width) return text.slice(0, width)
    const totalSpaces = width - text.length
    const left = Math.floor(totalSpaces / 2)
    const right = totalSpaces - left
    return " ".repeat(left) + text + " ".repeat(right)
  }

  const row = (label: string, value: string) => {
    const space = width - label.length - value.length
    if (space <= 0) {
      return `${label}\n  ${value}`
    }
    return `${label}${" ".repeat(space)}${value}`
  }

  const issued = new Date(data.created_at)
  const dateStr = issued.toLocaleDateString("en-PH", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "short",
    day: "2-digit",
  })
  const timeStr = issued.toLocaleTimeString("en-PH", {
    timeZone: "Asia/Manila",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  })

  const lines: string[] = []
  lines.push(padBoth(settings?.system_name || "UHVHAI"))
  if (settings?.sub_name) lines.push(padBoth(settings.sub_name))
  if (settings?.association_name) lines.push(padBoth(settings.association_name))
  if (settings?.address) lines.push(padBoth(settings.address))
  lines.push(div)
  lines.push(padBoth("*** OFFICIAL RECEIPT ***"))
  lines.push(padBoth("Monthly HOA Dues"))
  lines.push(div)

  lines.push(row("OR #:", data.reference_no))
  lines.push(row("Date:", dateStr))
  lines.push(row("Time:", timeStr))
  lines.push(row("Status:", "PAID"))
  lines.push(div)

  lines.push(row("Resident:", data.residence.name))
  lines.push(row("Reg. No:", data.residence.registration_no))
  if (data.residence.address) {
    lines.push(row("Address:", data.residence.address))
  }
  lines.push(div)

  lines.push("Applicable Months:")
  const perMonth = data.months.length ? data.amount / data.months.length : 0
  for (const m of data.months) {
    lines.push(
      row(
        `  ${m}`,
        `${symbol}${perMonth.toLocaleString("en-PH", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`
      )
    )
  }
  lines.push(row("Period:", data.applicable_period))
  lines.push(div)

  lines.push(
    row(
      "TOTAL PAID:",
      `${symbol}${data.amount.toLocaleString("en-PH", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`
    )
  )
  lines.push(div)

  lines.push(row("Collector:", data.collector_name))
  if (data.notes) {
    lines.push(row("Notes:", data.notes))
  }
  lines.push(div)

  lines.push(padBoth("Thank you for your payment!"))
  lines.push(padBoth("Please keep this receipt."))
  lines.push("\n\n\n") // Feed lines for tear-off

  return lines.join("\n")
}

/**
 * Executes direct printing on POS Steward / Handheld Android Terminals:
 * 1. Checks for injected Android POS Javascript Bridges (e.g., window.AndroidPOS, window.PosPrinter, window.printer)
 * 2. Checks for RawBT printing protocol (`rawbt:`)
 * 3. Falls back to standard browser `window.print()`
 */
export function directPrintTerminal(
  data: TerminalReceiptData,
  settings?: SystemSettings
): { success: boolean; method: string } {
  if (typeof window === "undefined") return { success: false, method: "ssr" }

  const text = buildReceiptText(data, settings)
  const win = window as any

  // 1. Direct Android WebView Hardware Bridge checks (POP steward / POS / Sunmi / Telpo / iPOS)
  const bridge =
    win.AndroidPOS ||
    win.PosPrinter ||
    win.Printer ||
    win.printer ||
    win.POS ||
    win.pos

  if (bridge) {
    try {
      if (typeof bridge.printText === "function") {
        bridge.printText(text)
        if (typeof bridge.lineWrap === "function") bridge.lineWrap(3)
        if (typeof bridge.cutPaper === "function") bridge.cutPaper()
        return { success: true, method: "hardware_bridge_printText" }
      }
      if (typeof bridge.printReceipt === "function") {
        bridge.printReceipt(text)
        return { success: true, method: "hardware_bridge_printReceipt" }
      }
      if (typeof bridge.print === "function") {
        bridge.print(text)
        return { success: true, method: "hardware_bridge_print" }
      }
    } catch (e) {
      console.warn("Hardware bridge print error:", e)
    }
  }

  // 2. Direct RawBT Thermal Print Scheme support (installed on many Android POS devices)
  try {
    const rawbtUri = `rawbt:base64,${btoa(unescape(encodeURIComponent(text)))}`
    // Attempt hidden iframe or anchor trigger without page unload
    const iframe = document.createElement("iframe")
    iframe.style.display = "none"
    iframe.src = rawbtUri
    document.body.appendChild(iframe)
    setTimeout(() => {
      try {
        document.body.removeChild(iframe)
      } catch {}
    }, 1500)
    return { success: true, method: "rawbt_thermal" }
  } catch (err) {
    console.warn("RawBT trigger error:", err)
  }

  // 3. Fallback: Native Browser Print Dialog
  try {
    document.body.classList.add("print-receipt")
    const cleanup = () => {
      document.body.classList.remove("print-receipt")
      window.removeEventListener("afterprint", cleanup)
    }
    window.addEventListener("afterprint", cleanup)
    window.print()
    return { success: true, method: "browser_print" }
  } catch (e) {
    console.error("Browser print error:", e)
    return { success: false, method: "failed" }
  }
}
