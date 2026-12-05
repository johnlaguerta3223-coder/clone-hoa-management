import { resolvePaymentReceiptBreakdown } from "@/lib/payment-months"
import type { SystemSettings } from "@/lib/system-settings"
import type { TerminalReceiptData } from "@/components/terminal/terminal-receipt"

function resolvePrintSymbol(rawSymbol?: string): string {
  const trimmed = (rawSymbol ?? "").trim()
  if (
    !trimmed ||
    !/^[\x20-\x7E]+$/.test(trimmed) ||
    trimmed.toUpperCase() === "PHP"
  ) {
    return "PHP "
  }
  return /^[A-Za-z]+$/.test(trimmed) ? `${trimmed} ` : trimmed
}

function formatReceiptAmount(value: number, symbol: string) {
  return `${symbol}${value.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

/**
 * Standard thermal printer BLE GATT service UUIDs (for silent auto-reconnect to paired IposPrinter).
 */
const IPOS_PRINTER_SERVICES = [
  "000018f0-0000-1000-8000-00805f9b34fb",
  "0000ffe0-0000-1000-8000-00805f9b34fb",
  "e7810a71-73ae-499d-8c15-faa9aef0c3f2",
  "49535343-fe7d-4ae5-8fa9-9fafd205e455",
  "6e400001-b5a3-f393-e0a9-e50e24dcca9e",
  "0000ff00-0000-1000-8000-00805f9b34fb",
]

const IPOS_NAME_REGEX = /iposprinter|innerprinter|q5[\s_-]?printer|pos[\s_-]?58/i

let cachedIposCharacteristic: any = null
let cachedIposDeviceName: string | null = null

/**
 * Builds formatted plain-text receipt for 58mm (32 chars) or 80mm (42 chars) thermal paper.
 */
export function buildReceiptText(
  data: TerminalReceiptData,
  settings?: SystemSettings
): string {
  const width = settings?.printer_paper_width === "80mm" ? 42 : 32
  const div = "-".repeat(width)
  const symbol = resolvePrintSymbol(settings?.currency_symbol)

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
  let dateStr = ""
  let timeStr = ""
  try {
    dateStr = issued.toLocaleDateString("en-PH", {
      timeZone: "Asia/Manila",
      year: "numeric",
      month: "short",
      day: "2-digit",
    })
    timeStr = issued.toLocaleTimeString("en-PH", {
      timeZone: "Asia/Manila",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
  } catch {
    dateStr = issued.toDateString()
    timeStr = issued.toTimeString().split(" ")[0]
  }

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
  const { subtotal, discount, promoFreeMonths, perMonth } =
    resolvePaymentReceiptBreakdown(data)
  for (const m of data.months) {
    lines.push(row(`  ${m}`, formatReceiptAmount(perMonth, symbol)))
  }
  lines.push(row("Period:", data.applicable_period))
  lines.push(div)

  if (discount > 0) {
    lines.push(row("Subtotal:", formatReceiptAmount(subtotal, symbol)))
    lines.push(
      row(
        `Promo (-${promoFreeMonths} mos):`,
        `-${formatReceiptAmount(discount, symbol)}`
      )
    )
  }
  lines.push(row("TOTAL PAID:", formatReceiptAmount(data.amount, symbol)))
  if (typeof data.amount_received === "number") {
    lines.push(
      row(
        "Cash Received:",
        `${symbol}${data.amount_received.toLocaleString("en-PH", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`
      )
    )
    const changeVal =
      typeof data.change === "number"
        ? data.change
        : Math.max(0, data.amount_received - data.amount)
    lines.push(
      row(
        "Change:",
        `${symbol}${changeVal.toLocaleString("en-PH", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`
      )
    )
  }
  lines.push(div)

  const systemName = settings?.system_name || "UHVHAI"
  const channel = data.channel || "Field Collector (Cash)"
  const isGoodStanding = data.good_standing !== false
  const standingLabel =
    data.standing || (isGoodStanding ? "GOOD STANDING (Q)" : "LATE")

  lines.push(row("Channel:", channel))
  lines.push(row("Standing:", standingLabel))
  lines.push(row("Collector:", data.collector_name))
  if (data.notes) {
    lines.push(row("Notes:", data.notes))
  }
  lines.push(div)

  lines.push(padBoth("Homeowner's Copy - Keep Safe"))
  lines.push(padBoth("Thank you for supporting UHVHAI!"))

  if (isGoodStanding) {
    const dbl = "=".repeat(width)
    lines.push("")
    lines.push(padBoth("-- TEAR HERE (RAFFLE STUB) --"))
    lines.push("")
    lines.push(dbl)
    lines.push(padBoth(`${systemName} EVENT RAFFLE TICKET`))
    lines.push(padBoth("(Quarterly / Fiesta / Xmas)"))
    lines.push(div)
    lines.push(row("TICKET #:", data.reference_no))
    lines.push(row("Name:", data.residence.name.toUpperCase()))
    lines.push(row("DHSUD-NCR:", data.residence.registration_no))
    if (data.residence.address) {
      lines.push(row("Address:", data.residence.address))
    }
    lines.push(row("Standing:", `${standingLabel} [OK]`))
    lines.push(row("Date:", dateStr))
    lines.push(div)
    lines.push(padBoth("Drop this stub at the HOA"))
    lines.push(padBoth("Raffle Box during HOA Events."))
    lines.push(padBoth("Valid for Good Standing only."))
    lines.push(dbl)
  } else {
    lines.push(div)
    lines.push(padBoth("Settle unpaid dues to unlock"))
    lines.push(padBoth("Good Standing Raffle Ticket!"))
  }

  lines.push("\n\n\n\n")

  return lines.join("\n")
}

/**
 * Builds binary ESC/POS byte sequence for IposPrinter 58mm / 80mm thermal paper.
 */
export function buildEscPosBytes(
  data: TerminalReceiptData,
  settings?: SystemSettings
): Uint8Array {
  const width = settings?.printer_paper_width === "80mm" ? 42 : 32
  const div = "-".repeat(width)
  const symbol = resolvePrintSymbol(settings?.currency_symbol)

  const bytes: number[] = []
  const textEncoder = new TextEncoder()

  const writeText = (str: string) => {
    const encoded = textEncoder.encode(str)
    for (let i = 0; i < encoded.length; i++) {
      bytes.push(encoded[i])
    }
  }

  const row = (label: string, value: string) => {
    const space = width - label.length - value.length
    if (space <= 0) return `${label}\n  ${value}\n`
    return `${label}${" ".repeat(space)}${value}\n`
  }

  // ESC @: Initialize printer
  bytes.push(0x1b, 0x40)
  // ESC t 0: Code table PC437
  bytes.push(0x1b, 0x74, 0x00)

  // Header: Center, Bold, Double Size
  bytes.push(0x1b, 0x61, 0x01)
  bytes.push(0x1b, 0x45, 0x01)
  bytes.push(0x1d, 0x21, 0x11)
  writeText((settings?.system_name || "UHVHAI") + "\n")

  bytes.push(0x1d, 0x21, 0x00)
  bytes.push(0x1b, 0x45, 0x00)

  if (settings?.sub_name) writeText(settings.sub_name + "\n")
  if (settings?.association_name) writeText(settings.association_name + "\n")
  if (settings?.address) writeText(settings.address + "\n")
  writeText(div + "\n")

  bytes.push(0x1b, 0x45, 0x01)
  writeText("*** OFFICIAL RECEIPT ***\n")
  writeText("Monthly HOA Dues\n")
  bytes.push(0x1b, 0x45, 0x00)
  writeText(div + "\n")

  // Details: Left Align
  bytes.push(0x1b, 0x61, 0x00)

  const issued = new Date(data.created_at)
  let dateStr = ""
  let timeStr = ""
  try {
    dateStr = issued.toLocaleDateString("en-PH", {
      timeZone: "Asia/Manila",
      year: "numeric",
      month: "short",
      day: "2-digit",
    })
    timeStr = issued.toLocaleTimeString("en-PH", {
      timeZone: "Asia/Manila",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
  } catch {
    dateStr = issued.toDateString()
    timeStr = issued.toTimeString().split(" ")[0]
  }

  writeText(row("OR #:", data.reference_no))
  writeText(row("Date:", dateStr))
  writeText(row("Time:", timeStr))
  writeText(row("Status:", "PAID"))
  writeText(div + "\n")

  writeText(row("Resident:", data.residence.name))
  writeText(row("Reg. No:", data.residence.registration_no))
  if (data.residence.address) {
    writeText(row("Address:", data.residence.address))
  }
  writeText(div + "\n")

  writeText("Applicable Months:\n")
  const { subtotal, discount, promoFreeMonths, perMonth } =
    resolvePaymentReceiptBreakdown(data)
  for (const m of data.months) {
    writeText(row(`  ${m}`, formatReceiptAmount(perMonth, symbol)))
  }
  writeText(row("Period:", data.applicable_period))
  writeText(div + "\n")

  if (discount > 0) {
    writeText(row("Subtotal:", formatReceiptAmount(subtotal, symbol)))
    writeText(
      row(
        `Promo (-${promoFreeMonths} mos):`,
        `-${formatReceiptAmount(discount, symbol)}`
      )
    )
  }
  // TOTAL PAID: Bold + Double Height
  bytes.push(0x1b, 0x45, 0x01)
  bytes.push(0x1d, 0x21, 0x01)
  writeText(row("TOTAL PAID:", formatReceiptAmount(data.amount, symbol)))
  bytes.push(0x1d, 0x21, 0x00)
  bytes.push(0x1b, 0x45, 0x00)
  if (typeof data.amount_received === "number") {
    writeText(
      row(
        "Cash Received:",
        `${symbol}${data.amount_received.toLocaleString("en-PH", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`
      )
    )
    const changeVal =
      typeof data.change === "number"
        ? data.change
        : Math.max(0, data.amount_received - data.amount)
    writeText(
      row(
        "Change:",
        `${symbol}${changeVal.toLocaleString("en-PH", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`
      )
    )
  }
  writeText(div + "\n")

  const systemName = settings?.system_name || "UHVHAI"
  const channel = data.channel || "Field Collector (Cash)"
  const isGoodStanding = data.good_standing !== false
  const standingLabel =
    data.standing || (isGoodStanding ? "GOOD STANDING (Q)" : "LATE")

  writeText(row("Channel:", channel))
  writeText(row("Standing:", standingLabel))
  writeText(row("Collector:", data.collector_name))
  if (data.notes) {
    writeText(row("Notes:", data.notes))
  }
  writeText(div + "\n")

  // Footer: Center Align
  bytes.push(0x1b, 0x61, 0x01)
  writeText("Homeowner's Copy - Keep Safe\n")
  writeText("Thank you for supporting UHVHAI!\n")

  if (isGoodStanding) {
    const dbl = "=".repeat(width)
    writeText("\n")
    writeText("-- TEAR HERE (RAFFLE STUB) --\n")
    writeText("\n")
    writeText(dbl + "\n")
    bytes.push(0x1b, 0x45, 0x01)
    writeText(`${systemName} EVENT RAFFLE TICKET\n`)
    bytes.push(0x1b, 0x45, 0x00)
    writeText("(Quarterly / Fiesta / Xmas)\n")
    writeText(div + "\n")

    bytes.push(0x1b, 0x61, 0x00)
    writeText(row("TICKET #:", data.reference_no))
    writeText(row("Name:", data.residence.name.toUpperCase()))
    writeText(row("DHSUD-NCR:", data.residence.registration_no))
    if (data.residence.address) {
      writeText(row("Address:", data.residence.address))
    }
    writeText(row("Standing:", `${standingLabel} [OK]`))
    writeText(row("Date:", dateStr))
    writeText(div + "\n")

    bytes.push(0x1b, 0x61, 0x01)
    writeText("Drop this stub at the HOA\n")
    writeText("Raffle Box during HOA Events.\n")
    writeText("Valid for Good Standing only.\n")
    writeText(dbl + "\n")
  } else {
    writeText(div + "\n")
    writeText("Settle unpaid dues to unlock\n")
    writeText("Good Standing Raffle Ticket!\n")
  }

  // Feed 4 lines + Cut
  bytes.push(0x1b, 0x64, 0x04)
  bytes.push(0x1d, 0x56, 0x42, 0x00)

  return new Uint8Array(bytes)
}

/**
 * 1. Native Android IposPrinter / POS Steward / Sunmi JS Bridge check.
 */
function tryIposNativeBridge(
  text: string,
  rawBytes: Uint8Array
): { success: boolean; method: string; bridgeName?: string } | null {
  if (typeof window === "undefined") return null
  const win = window as any

  const candidateNames = [
    // IposPrinter specific bridges first
    "IposPrinter",
    "IPosPrinter",
    "iposPrinter",
    "iposprinter",
    "IPOSPrinter",
    "ipos",
    // POS Steward / Sunmi / Android POS bridges
    "POSSteward",
    "posSteward",
    "POS_Steward",
    "steward",
    "SunmiBridge",
    "sunmiBridge",
    "SunmiPrinter",
    "sunmiPrinter",
    "AndroidPOS",
    "androidPOS",
    "AndroidPrintBridge",
    "PosPrinter",
    "posPrinter",
    "Printer",
    "printer",
    "POS",
    "pos",
    "woyou",
    "Woyou",
  ]

  for (const name of candidateNames) {
    const bridge = win[name]
    if (bridge && typeof bridge === "object") {
      try {
        if (typeof bridge.printerInit === "function") {
          bridge.printerInit()
        }
        if (typeof bridge.printText === "function") {
          bridge.printText(text)
          if (typeof bridge.printerPerformPrint === "function") {
            bridge.printerPerformPrint(100)
          } else if (typeof bridge.lineWrap === "function") {
            bridge.lineWrap(3)
          }
          if (typeof bridge.cutPaper === "function") bridge.cutPaper()
          return { success: true, method: "IposPrinter Bridge", bridgeName: name }
        }
        if (typeof bridge.printSpecifiedTypeText === "function") {
          bridge.printSpecifiedTypeText(text, "ST", 24)
          if (typeof bridge.printerPerformPrint === "function") {
            bridge.printerPerformPrint(100)
          }
          return { success: true, method: "IposPrinter Bridge", bridgeName: name }
        }
        if (typeof bridge.printOriginalText === "function") {
          bridge.printOriginalText(text)
          return { success: true, method: "IposPrinter Bridge", bridgeName: name }
        }
        if (typeof bridge.sendRawData === "function") {
          bridge.sendRawData(rawBytes)
          return { success: true, method: "IposPrinter Bridge", bridgeName: name }
        }
        if (typeof bridge.printReceipt === "function") {
          bridge.printReceipt(text)
          return { success: true, method: "IposPrinter Bridge", bridgeName: name }
        }
        if (typeof bridge.print === "function") {
          bridge.print(text)
          return { success: true, method: "IposPrinter Bridge", bridgeName: name }
        }
      } catch (err) {
        console.warn(`IposPrinter bridge ${name} failed:`, err)
      }
    }
  }

  return null
}

/**
 * 2. Silent auto-connect to an already paired/authorized IposPrinter without any Bluetooth UI.
 */
async function tryAutoConnectIposPrinter(
  bytes: Uint8Array
): Promise<{ success: boolean; printerName?: string }> {
  try {
    if (!cachedIposCharacteristic) {
      const navBt = (navigator as any)?.bluetooth
      if (!navBt || typeof navBt.getDevices !== "function") {
        return { success: false }
      }
      const devices: any[] = await navBt.getDevices()
      const iposDevice = devices.find(
        (d) => typeof d?.name === "string" && IPOS_NAME_REGEX.test(d.name)
      )
      if (!iposDevice || !iposDevice.gatt) {
        return { success: false }
      }

      const server = await iposDevice.gatt.connect()
      let service: any = null
      for (const uuid of IPOS_PRINTER_SERVICES) {
        try {
          service = await server.getPrimaryService(uuid)
          if (service) break
        } catch {
          // try next UUID
        }
      }
      if (!service) return { success: false }

      const chars = await service.getCharacteristics()
      const writeChar = chars.find(
        (c: any) =>
          c.properties?.write ||
          c.properties?.writeWithoutResponse ||
          c.properties?.writeWithResponse
      )
      if (!writeChar) return { success: false }

      cachedIposCharacteristic = writeChar
      cachedIposDeviceName = iposDevice.name || "IposPrinter"
      iposDevice.addEventListener("gattserverdisconnected", () => {
        cachedIposCharacteristic = null
      })
    }

    const CHUNK_SIZE = 50
    for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
      const chunk = bytes.slice(i, i + CHUNK_SIZE)
      if (cachedIposCharacteristic.writeValueWithoutResponse) {
        await cachedIposCharacteristic.writeValueWithoutResponse(chunk)
      } else {
        await cachedIposCharacteristic.writeValue(chunk)
      }
      await new Promise((r) => setTimeout(r, 20))
    }

    return { success: true, printerName: cachedIposDeviceName || "IposPrinter" }
  } catch {
    cachedIposCharacteristic = null
    return { success: false }
  }
}

/**
 * 3. Local Android Print Service WebSocket (e.g. RawBT / local IposPrinter bridge on ws://127.0.0.1:40213/).
 * Fails fast (400ms) if no local print daemon is running.
 */
function tryLocalPrintSocket(bytes: Uint8Array): Promise<boolean> {
  if (typeof window === "undefined" || typeof WebSocket === "undefined") {
    return Promise.resolve(false)
  }

  return new Promise((resolve) => {
    let settled = false
    const finish = (ok: boolean) => {
      if (settled) return
      settled = true
      clearTimeout(timeout)
      resolve(ok)
    }

    const timeout = setTimeout(() => {
      try {
        ws.close()
      } catch {}
      finish(false)
    }, 450)

    let ws: WebSocket
    try {
      ws = new WebSocket("ws://127.0.0.1:40213/")
    } catch {
      finish(false)
      return
    }

    ws.onopen = () => {
      try {
        ws.send(bytes)
        setTimeout(() => {
          try {
            ws.close()
          } catch {}
          finish(true)
        }, 100)
      } catch {
        finish(false)
      }
    }

    ws.onerror = () => {
      finish(false)
    }
  })
}

/**
 * Automatically prints directly to IposPrinter on the Q5PRO handheld terminal:
 * 1. Native IposPrinter / POS Steward WebView Bridge
 * 2. Silent auto-connect to paired IposPrinter
 * 3. Local Android IposPrinter / RawBT WebSocket daemon
 * 4. Instant 58mm Browser Print (Android Print Spooler) fallback
 */
export async function directPrintTerminal(
  data: TerminalReceiptData,
  settings?: SystemSettings
): Promise<{
  success: boolean
  method: string
  bridgeName?: string
  printerName?: string
}> {
  if (typeof window === "undefined") {
    return { success: false, method: "ssr" }
  }

  const text = buildReceiptText(data, settings)
  const bytes = buildEscPosBytes(data, settings)

  // 1. Native IposPrinter / POS Steward JS Bridge
  const bridgeRes = tryIposNativeBridge(text, bytes)
  if (bridgeRes) {
    return bridgeRes
  }

  // 2. Silent automatic connection to paired IposPrinter
  const autoRes = await tryAutoConnectIposPrinter(bytes)
  if (autoRes.success) {
    return {
      success: true,
      method: "IposPrinter Direct",
      printerName: autoRes.printerName || "IposPrinter",
    }
  }

  // 3. Local Android IposPrinter / RawBT Print Socket
  const wsOk = await tryLocalPrintSocket(bytes)
  if (wsOk) {
    return {
      success: true,
      method: "IposPrinter Service",
      printerName: "IposPrinter",
    }
  }

  // 4. Instant 58mm Print Fallback (works out-of-the-box on Q5PRO)
  const printRes = triggerBrowserPrint()
  return {
    success: printRes.success,
    method: "IposPrinter (Print Spooler)",
  }
}

/**
 * Triggers standard 58mm thermal browser print (@media print styling).
 */
export function triggerBrowserPrint(): { success: boolean; method: string } {
  if (typeof window === "undefined") return { success: false, method: "ssr" }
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
