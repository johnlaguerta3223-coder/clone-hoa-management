import { NativeModules, Platform } from "react-native"
import * as Print from "expo-print"
import { formatManilaDateShort, formatManilaTime } from "../lib/date-format"
import { resolvePaymentReceiptBreakdown } from "../lib/payment-months"
import type { SystemSettings, TerminalReceiptData } from "../lib/types"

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

function formatReceiptAmount(value: number, symbol: string): string {
  try {
    return `${symbol}${value.toLocaleString("en-PH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`
  } catch {
    return `${symbol}${value.toFixed(2)}`
  }
}

/**
 * Identical plain-text receipt layout for 58mm (32 chars) or 80mm (42 chars) thermal paper.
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
    if (space <= 0) return `${label}\n  ${value}`
    return `${label}${" ".repeat(space)}${value}`
  }

  const issued = new Date(data.created_at)
  const dateStr = formatManilaDateShort(issued)
  const timeStr = formatManilaTime(issued)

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
      row("Cash Received:", formatReceiptAmount(data.amount_received, symbol))
    )
    const changeVal =
      typeof data.change === "number"
        ? data.change
        : Math.max(0, data.amount_received - data.amount)
    lines.push(row("Change:", formatReceiptAmount(changeVal, symbol)))
  }
  lines.push(div)

  lines.push(row("Collector:", data.collector_name))
  if (data.notes) {
    lines.push(row("Notes:", data.notes))
  }
  lines.push(div)

  lines.push(padBoth("Thank you for your payment!"))
  lines.push(padBoth("Please keep this receipt."))
  lines.push("\n\n\n\n")

  return lines.join("\n")
}

/**
 * Binary ESC/POS byte sequence for IposPrinter 58mm / 80mm thermal paper.
 */
export function buildEscPosBytes(
  data: TerminalReceiptData,
  settings?: SystemSettings
): Uint8Array {
  const width = settings?.printer_paper_width === "80mm" ? 42 : 32
  const div = "-".repeat(width)
  const symbol = resolvePrintSymbol(settings?.currency_symbol)
  const bytes: number[] = []

  const writeText = (str: string) => {
    for (let i = 0; i < str.length; i++) {
      const code = str.charCodeAt(i)
      bytes.push(code <= 0x7f ? code : 0x3f)
    }
  }

  const row = (label: string, value: string) => {
    const space = width - label.length - value.length
    if (space <= 0) return `${label}\n  ${value}\n`
    return `${label}${" ".repeat(space)}${value}\n`
  }

  // ESC @ Initialize + Code table PC437
  bytes.push(0x1b, 0x40, 0x1b, 0x74, 0x00)

  // Center, Bold, Double Size
  bytes.push(0x1b, 0x61, 0x01, 0x1b, 0x45, 0x01, 0x1d, 0x21, 0x11)
  writeText((settings?.system_name || "UHVHAI") + "\n")

  bytes.push(0x1d, 0x21, 0x00, 0x1b, 0x45, 0x00)
  if (settings?.sub_name) writeText(settings.sub_name + "\n")
  if (settings?.association_name) writeText(settings.association_name + "\n")
  if (settings?.address) writeText(settings.address + "\n")
  writeText(div + "\n")

  bytes.push(0x1b, 0x45, 0x01)
  writeText("*** OFFICIAL RECEIPT ***\n")
  writeText("Monthly HOA Dues\n")
  bytes.push(0x1b, 0x45, 0x00)
  writeText(div + "\n")

  // Left Align
  bytes.push(0x1b, 0x61, 0x00)
  const issued = new Date(data.created_at)
  writeText(row("OR #:", data.reference_no))
  writeText(row("Date:", formatManilaDateShort(issued)))
  writeText(row("Time:", formatManilaTime(issued)))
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

  bytes.push(0x1b, 0x45, 0x01, 0x1d, 0x21, 0x01)
  writeText(row("TOTAL PAID:", formatReceiptAmount(data.amount, symbol)))
  bytes.push(0x1d, 0x21, 0x00, 0x1b, 0x45, 0x00)

  if (typeof data.amount_received === "number") {
    writeText(
      row("Cash Received:", formatReceiptAmount(data.amount_received, symbol))
    )
    const changeVal =
      typeof data.change === "number"
        ? data.change
        : Math.max(0, data.amount_received - data.amount)
    writeText(row("Change:", formatReceiptAmount(changeVal, symbol)))
  }
  writeText(div + "\n")

  writeText(row("Collector:", data.collector_name))
  if (data.notes) {
    writeText(row("Notes:", data.notes))
  }
  writeText(div + "\n")

  // Center footer + Feed 4 lines + Cut
  bytes.push(0x1b, 0x61, 0x01)
  writeText("Thank you for your payment!\n")
  writeText("Please keep this receipt.\n")
  bytes.push(0x1b, 0x64, 0x04, 0x1d, 0x56, 0x42, 0x00)

  return new Uint8Array(bytes)
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

/**
 * 58mm / 80mm HTML receipt matching TerminalReceipt for Android Print Spooler / expo-print.
 */
export function buildReceiptHtml(
  data: TerminalReceiptData,
  settings?: SystemSettings
): string {
  const paperWidth = settings?.printer_paper_width === "80mm" ? "80mm" : "58mm"
  const symbol = resolvePrintSymbol(settings?.currency_symbol)
  const issued = new Date(data.created_at)
  const dateStr = formatManilaDateShort(issued)
  const timeStr = formatManilaTime(issued)
  const { subtotal, discount, promoFreeMonths, perMonth } =
    resolvePaymentReceiptBreakdown(data)

  const systemName = escapeHtml(settings?.system_name || "UHVHAI")
  const subName = escapeHtml(
    settings?.sub_name || "United Homeowners of Vista Verde"
  )
  const assocName = escapeHtml(
    settings?.association_name || "Executive Village Association Inc."
  )
  const address = escapeHtml(settings?.address || "Barangay 173, Caloocan City")

  const monthsRows = data.months
    .map(
      (m) =>
        `<div class="row"><span>${escapeHtml(m)}</span><span>${escapeHtml(formatReceiptAmount(perMonth, symbol))}</span></div>`
    )
    .join("")

  const promoRows =
    discount > 0
      ? `<div class="row"><span class="muted">Subtotal</span><span>${escapeHtml(formatReceiptAmount(subtotal, symbol))}</span></div>
         <div class="row"><span class="muted">Promo (-${promoFreeMonths} mos.)</span><span>-${escapeHtml(formatReceiptAmount(discount, symbol))}</span></div>`
      : ""

  const cashRows =
    typeof data.amount_received === "number"
      ? `<div class="row"><span class="muted">Cash Received</span><span>${escapeHtml(formatReceiptAmount(data.amount_received, symbol))}</span></div>
         <div class="row"><span class="muted">Change</span><strong>${escapeHtml(
           formatReceiptAmount(
             typeof data.change === "number"
               ? data.change
               : Math.max(0, data.amount_received - data.amount),
             symbol
           )
         )}</strong></div>`
      : ""

  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      @page { size: ${paperWidth} auto; margin: 0; }
      body {
        width: ${paperWidth};
        margin: 0 auto;
        padding: 10px 8px;
        font-family: monospace;
        font-size: 11px;
        line-height: 1.45;
        color: #171717;
        background: #ffffff;
      }
      .center { text-align: center; }
      .title { font-size: 14px; font-weight: 900; letter-spacing: 2px; }
      .sub { font-size: 10px; font-weight: 600; text-transform: uppercase; }
      .small { font-size: 10px; }
      .divider { border-top: 1px dashed #737373; margin: 6px 0; }
      .row { display: flex; justify-content: space-between; gap: 8px; }
      .muted { color: #525252; }
      .total { display: flex; justify-content: space-between; font-size: 13px; font-weight: 900; margin-top: 4px; }
    </style>
  </head>
  <body>
    <div class="center">
      <div class="title">${systemName}</div>
      ${subName ? `<div class="sub">${subName}</div>` : ""}
      ${assocName ? `<div class="small">${assocName}</div>` : ""}
      ${address ? `<div class="small">${address}</div>` : ""}
      <div class="divider"></div>
      <div style="font-weight:700;letter-spacing:2px;">OFFICIAL RECEIPT</div>
      <div class="small">Monthly HOA Dues</div>
    </div>
    <div class="divider"></div>
    <div class="row"><span class="muted">OR #</span><strong>${escapeHtml(data.reference_no)}</strong></div>
    <div class="row"><span class="muted">Date</span><span>${escapeHtml(dateStr)}</span></div>
    <div class="row"><span class="muted">Time</span><span>${escapeHtml(timeStr)}</span></div>
    <div class="row"><span class="muted">Status</span><strong>*** ${escapeHtml(data.status.toUpperCase())} ***</strong></div>
    <div class="divider"></div>
    <div class="row"><span class="muted">Resident</span><strong>${escapeHtml(data.residence.name)}</strong></div>
    <div class="row"><span class="muted">Reg. No.</span><span>${escapeHtml(data.residence.registration_no)}</span></div>
    <div class="row"><span class="muted">Address</span><span>${escapeHtml(data.residence.address || "—")}</span></div>
    <div class="divider"></div>
    <div class="muted">Applicable months (${data.months.length})</div>
    ${monthsRows}
    <div class="row"><span class="muted">Period</span><span>${escapeHtml(data.applicable_period)}</span></div>
    <div class="divider"></div>
    ${promoRows}
    <div class="total"><span>TOTAL PAID</span><span>${escapeHtml(formatReceiptAmount(data.amount, symbol))}</span></div>
    ${cashRows}
    <div class="divider"></div>
    <div class="row"><span class="muted">Collector</span><strong>${escapeHtml(data.collector_name)}</strong></div>
    ${data.notes ? `<div class="row"><span class="muted">Notes</span><span>${escapeHtml(data.notes)}</span></div>` : ""}
    <div class="divider"></div>
    <div class="center small">
      <div style="font-weight:700;">Thank you for your payment!</div>
      <div>Please keep this receipt for your records.</div>
      <div style="margin-top:6px;letter-spacing:3px;">||| || ||| | |||| ||</div>
      <div>${escapeHtml(data.reference_no)}</div>
    </div>
  </body>
</html>`
}

/**
 * Local Android Print Service WebSocket (RawBT / IposPrinter daemon on ws://127.0.0.1:40213/).
 */
function tryLocalPrintSocket(bytes: Uint8Array): Promise<boolean> {
  if (typeof WebSocket === "undefined") {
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
        }, 120)
      } catch {
        finish(false)
      }
    }

    ws.onerror = () => finish(false)
  })
}

function bytesToBase64(bytes: Uint8Array): string {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
  let out = ""
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i]
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0
    const triple = (a << 16) | (b << 8) | c
    out += chars[(triple >> 18) & 63]
    out += chars[(triple >> 12) & 63]
    out += i + 1 < bytes.length ? chars[(triple >> 6) & 63] : "="
    out += i + 2 < bytes.length ? chars[triple & 63] : "="
  }
  return out
}

type NativePrintResult = {
  success: boolean
  method?: string
  printerName?: string
  error?: string
}

async function tryNativeDirectPrint(
  bytes: Uint8Array,
  settings?: SystemSettings
): Promise<NativePrintResult | null> {
  if (Platform.OS !== "android") return null
  const mod = NativeModules.IposPrinterModule as
    | {
        printEscPos?: (
          base64Bytes: string,
          printerType: string,
          printerTarget: string
        ) => Promise<NativePrintResult>
      }
    | undefined
  if (!mod?.printEscPos) return null

  try {
    const base64 = bytesToBase64(bytes)
    return await mod.printEscPos(
      base64,
      settings?.printer_type || "escpos_bluetooth",
      settings?.printer_target || ""
    )
  } catch {
    return null
  }
}

/**
 * Direct thermal print pipeline for React Native (Android Q5PRO / IposPrinter / Bluetooth / Network):
 * 1. Native Android Bluetooth Classic SPP (InnerPrinter / IposPrinter / POS-58) & TCP 9100 (zero dialog)
 * 2. Local Android IposPrinter / RawBT WebSocket daemon (ESC/POS bytes)
 * 3. Native OS Print Spooler via expo-print (58mm / 80mm HTML receipt)
 */
export async function directPrintTerminal(
  data: TerminalReceiptData,
  settings?: SystemSettings
): Promise<{
  success: boolean
  method: string
  printerName?: string
}> {
  const bytes = buildEscPosBytes(data, settings)

  // 1. Native Android direct ESC/POS print (Bluetooth Classic SPP / Network TCP 9100)
  const nativeRes = await tryNativeDirectPrint(bytes, settings)
  if (nativeRes?.success) {
    return {
      success: true,
      method: nativeRes.method || "IposPrinter Direct",
      printerName: nativeRes.printerName || "IposPrinter",
    }
  }

  // 2. Local Android IposPrinter / RawBT WebSocket daemon
  const wsOk = await tryLocalPrintSocket(bytes)
  if (wsOk) {
    return {
      success: true,
      method: "IposPrinter Service",
      printerName: "IposPrinter",
    }
  }

  // 3. Android Print Spooler fallback
  try {
    const html = buildReceiptHtml(data, settings)
    await Print.printAsync({ html })
    return {
      success: true,
      method: "IposPrinter (Print Spooler)",
    }
  } catch {
    return {
      success: false,
      method: "Print Cancelled / Unavailable",
    }
  }
}
