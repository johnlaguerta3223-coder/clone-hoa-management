import { NativeModules, Platform } from "react-native"
import * as Print from "expo-print"
import {
  formatManilaDateShort,
  formatManilaDateWithTime,
} from "../lib/date-format"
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

function resolveHtmlSymbol(rawSymbol?: string): string {
  const trimmed = (rawSymbol ?? "").trim()
  if (!trimmed || trimmed.toUpperCase() === "PHP") {
    return "₱"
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

function formatKeyValue(label: string, value: string, labelWidth = 11): string {
  const padded =
    label.length < labelWidth ? label.padEnd(labelWidth, " ") : `${label} `
  return `${padded}${value}`
}

/**
 * Plain-text thermal receipt + tear-off raffle stub for 58mm (32 chars) or 80mm (42 chars).
 */
export function buildReceiptText(
  data: TerminalReceiptData,
  settings?: SystemSettings
): string {
  const width = settings?.printer_paper_width === "80mm" ? 42 : 32
  const dbl = "=".repeat(width)
  const div = "-".repeat(width)
  const symbol = resolvePrintSymbol(settings?.currency_symbol)

  const padBoth = (text: string) => {
    if (text.length >= width) return text.slice(0, width)
    const totalSpaces = width - text.length
    const left = Math.floor(totalSpaces / 2)
    const right = totalSpaces - left
    return " ".repeat(left) + text + " ".repeat(right)
  }

  const splitRow = (leftText: string, rightText: string) => {
    const space = width - leftText.length - rightText.length
    if (space <= 0) return `${leftText}\n  ${rightText}`
    return `${leftText}${" ".repeat(space)}${rightText}`
  }

  const issued = new Date(data.created_at)
  const dateTimeStr = formatManilaDateWithTime(issued)
  const dateOnlyStr = formatManilaDateShort(issued)
  const systemName = settings?.system_name || "UHVHAI"
  const subName = settings?.sub_name || "UNITED HILLCREST VILLAGE"
  const assocName =
    settings?.association_name || "Homeowners Association, Inc."
  const address = settings?.address || "Brgy. Congress 173, North Caloocan"
  const channel = data.channel || "Field Collector (Cash)"
  const residentName = (data.residence.name || "—").toUpperCase()
  const paidBy = data.residence.ownership || "Owner"
  const standing = data.standing || "GOOD STANDING (Q)"
  const isGoodStanding = data.good_standing !== false
  const stubAddress =
    data.residence.stub_address || data.residence.address || "-"

  const { subtotal, discount, promoFreeMonths, perMonth } =
    resolvePaymentReceiptBreakdown(data)

  const lines: string[] = []
  lines.push(dbl)
  lines.push(padBoth(systemName))
  if (subName) lines.push(padBoth(subName))
  if (assocName) lines.push(padBoth(assocName))
  lines.push(padBoth("Since 1990"))
  if (address) lines.push(padBoth(address))
  lines.push(div)
  lines.push(padBoth("OFFICIAL RECEIPT"))
  lines.push(padBoth("Monthly HOA Dues"))
  lines.push(div)

  lines.push(formatKeyValue("OR #:", data.reference_no))
  lines.push(formatKeyValue("Date:", dateTimeStr))
  lines.push(formatKeyValue("Status:", `*** ${data.status.toUpperCase()} ***`))
  lines.push(formatKeyValue("Channel:", channel))
  lines.push(div)

  lines.push(formatKeyValue("Resident:", residentName))
  lines.push(formatKeyValue("DHSUD-NCR:", data.residence.registration_no))
  lines.push(formatKeyValue("Address:", data.residence.address || "-"))
  lines.push(formatKeyValue("Paid By:", paidBy))
  lines.push(div)

  lines.push(`Covered Months (${data.months.length}):`)
  for (const m of data.months) {
    lines.push(splitRow(`  ${m}`, formatReceiptAmount(perMonth, symbol)))
  }
  if (discount > 0) {
    lines.push(splitRow("Subtotal:", formatReceiptAmount(subtotal, symbol)))
    lines.push(
      splitRow(
        `Promo (-${promoFreeMonths} mos):`,
        `-${formatReceiptAmount(discount, symbol)}`
      )
    )
  }
  lines.push(div)

  lines.push(splitRow("TOTAL PAID:", formatReceiptAmount(data.amount, symbol)))
  lines.push(formatKeyValue("Standing:", standing))
  lines.push(formatKeyValue("Collector:", data.collector_name))
  lines.push(div)

  lines.push(padBoth("Homeowner's Copy - Keep Safe"))
  lines.push(dbl)
  lines.push("")
  lines.push(padBoth("--- TEAR HERE (RAFFLE STUB) ---"))
  lines.push("")
  lines.push(dbl)
  lines.push(padBoth(`${systemName} EVENT RAFFLE TICKET`))
  lines.push(padBoth("(Quarterly / Fiesta / Xmas)"))
  lines.push(div)

  lines.push(formatKeyValue("TICKET #:", data.reference_no))
  lines.push(formatKeyValue("Name:", residentName))
  lines.push(formatKeyValue("Address:", stubAddress))
  lines.push(formatKeyValue("DHSUD-NCR:", data.residence.registration_no))
  lines.push(
    formatKeyValue("Status:", isGoodStanding ? `${standing} [OK]` : standing)
  )
  lines.push(formatKeyValue("Date:", dateOnlyStr))
  lines.push(div)

  lines.push(padBoth("Drop this stub at the HOA"))
  lines.push(padBoth("Raffle Box during HOA Events."))
  lines.push(padBoth("Valid for Good Standing only."))
  lines.push(dbl)
  lines.push("\n\n\n")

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
  const dbl = "=".repeat(width)
  const div = "-".repeat(width)
  const symbol = resolvePrintSymbol(settings?.currency_symbol)
  const bytes: number[] = []

  const writeText = (str: string) => {
    for (let i = 0; i < str.length; i++) {
      const code = str.charCodeAt(i)
      bytes.push(code <= 0x7f ? code : 0x3f)
    }
  }

  const splitRow = (leftText: string, rightText: string) => {
    const space = width - leftText.length - rightText.length
    if (space <= 0) return `${leftText}\n  ${rightText}\n`
    return `${leftText}${" ".repeat(space)}${rightText}\n`
  }

  const issued = new Date(data.created_at)
  const dateTimeStr = formatManilaDateWithTime(issued)
  const dateOnlyStr = formatManilaDateShort(issued)
  const systemName = settings?.system_name || "UHVHAI"
  const subName = settings?.sub_name || "UNITED HILLCREST VILLAGE"
  const assocName =
    settings?.association_name || "Homeowners Association, Inc."
  const address = settings?.address || "Brgy. Congress 173, North Caloocan"
  const channel = data.channel || "Field Collector (Cash)"
  const residentName = (data.residence.name || "-").toUpperCase()
  const paidBy = data.residence.ownership || "Owner"
  const standing = data.standing || "GOOD STANDING (Q)"
  const isGoodStanding = data.good_standing !== false
  const stubAddress =
    data.residence.stub_address || data.residence.address || "-"

  const { subtotal, discount, promoFreeMonths, perMonth } =
    resolvePaymentReceiptBreakdown(data)

  // ESC @ Initialize + Code table PC437
  bytes.push(0x1b, 0x40, 0x1b, 0x74, 0x00)

  // Center header
  bytes.push(0x1b, 0x61, 0x01)
  writeText(dbl + "\n")
  bytes.push(0x1b, 0x45, 0x01)
  writeText(systemName + "\n")
  if (subName) writeText(subName + "\n")
  bytes.push(0x1b, 0x45, 0x00)
  if (assocName) writeText(assocName + "\n")
  writeText("Since 1990\n")
  if (address) writeText(address + "\n")
  writeText(div + "\n")

  bytes.push(0x1b, 0x45, 0x01)
  writeText("OFFICIAL RECEIPT\n")
  bytes.push(0x1b, 0x45, 0x00)
  writeText("Monthly HOA Dues\n")
  writeText(div + "\n")

  // Left Align
  bytes.push(0x1b, 0x61, 0x00)
  writeText(formatKeyValue("OR #:", data.reference_no) + "\n")
  writeText(formatKeyValue("Date:", dateTimeStr) + "\n")
  bytes.push(0x1b, 0x45, 0x01)
  writeText(
    formatKeyValue("Status:", `*** ${data.status.toUpperCase()} ***`) + "\n"
  )
  bytes.push(0x1b, 0x45, 0x00)
  writeText(formatKeyValue("Channel:", channel) + "\n")
  writeText(div + "\n")

  writeText(formatKeyValue("Resident:", residentName) + "\n")
  writeText(formatKeyValue("DHSUD-NCR:", data.residence.registration_no) + "\n")
  writeText(formatKeyValue("Address:", data.residence.address || "-") + "\n")
  writeText(formatKeyValue("Paid By:", paidBy) + "\n")
  writeText(div + "\n")

  writeText(`Covered Months (${data.months.length}):\n`)
  for (const m of data.months) {
    writeText(splitRow(`  ${m}`, formatReceiptAmount(perMonth, symbol)))
  }
  if (discount > 0) {
    writeText(splitRow("Subtotal:", formatReceiptAmount(subtotal, symbol)))
    writeText(
      splitRow(
        `Promo (-${promoFreeMonths} mos):`,
        `-${formatReceiptAmount(discount, symbol)}`
      )
    )
  }
  writeText(div + "\n")

  bytes.push(0x1b, 0x45, 0x01)
  writeText(splitRow("TOTAL PAID:", formatReceiptAmount(data.amount, symbol)))
  bytes.push(0x1b, 0x45, 0x00)
  writeText(formatKeyValue("Standing:", standing) + "\n")
  writeText(formatKeyValue("Collector:", data.collector_name) + "\n")
  writeText(div + "\n")

  // Center footer
  bytes.push(0x1b, 0x61, 0x01)
  writeText("Homeowner's Copy - Keep Safe\n")
  writeText(dbl + "\n\n")
  writeText("--- TEAR HERE (RAFFLE STUB) ---\n\n")

  // Raffle stub
  writeText(dbl + "\n")
  bytes.push(0x1b, 0x45, 0x01)
  writeText(`${systemName} EVENT RAFFLE TICKET\n`)
  bytes.push(0x1b, 0x45, 0x00)
  writeText("(Quarterly / Fiesta / Xmas)\n")
  writeText(div + "\n")

  bytes.push(0x1b, 0x61, 0x00)
  writeText(formatKeyValue("TICKET #:", data.reference_no) + "\n")
  writeText(formatKeyValue("Name:", residentName) + "\n")
  writeText(formatKeyValue("Address:", stubAddress) + "\n")
  writeText(formatKeyValue("DHSUD-NCR:", data.residence.registration_no) + "\n")
  writeText(
    formatKeyValue("Status:", isGoodStanding ? `${standing} [OK]` : standing) +
      "\n"
  )
  writeText(formatKeyValue("Date:", dateOnlyStr) + "\n")
  writeText(div + "\n")

  bytes.push(0x1b, 0x61, 0x01)
  writeText("Drop this stub at the HOA\n")
  writeText("Raffle Box during HOA Events.\n")
  writeText("Valid for Good Standing only.\n")
  writeText(dbl + "\n")

  // Feed 4 lines + Cut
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
  const symbol = resolveHtmlSymbol(settings?.currency_symbol)
  const issued = new Date(data.created_at)
  const dateTimeStr = formatManilaDateWithTime(issued)
  const dateOnlyStr = formatManilaDateShort(issued)
  const { subtotal, discount, promoFreeMonths, perMonth } =
    resolvePaymentReceiptBreakdown(data)

  const systemName = escapeHtml(settings?.system_name || "UHVHAI")
  const subName = escapeHtml(settings?.sub_name || "UNITED HILLCREST VILLAGE")
  const assocName = escapeHtml(
    settings?.association_name || "Homeowners Association, Inc."
  )
  const address = escapeHtml(
    settings?.address || "Brgy. Congress 173, North Caloocan"
  )
  const channel = escapeHtml(data.channel || "Field Collector (Cash)")
  const residentName = escapeHtml((data.residence.name || "—").toUpperCase())
  const paidBy = escapeHtml(data.residence.ownership || "Owner")
  const standing = escapeHtml(data.standing || "GOOD STANDING (Q)")
  const isGoodStanding = data.good_standing !== false
  const stubAddress = escapeHtml(
    data.residence.stub_address || data.residence.address || "—"
  )

  const monthsRows = data.months
    .map(
      (m) =>
        `<div class="split"><span>&nbsp;&nbsp;${escapeHtml(m)}</span><span>${escapeHtml(formatReceiptAmount(perMonth, symbol))}</span></div>`
    )
    .join("")

  const promoRows =
    discount > 0
      ? `<div class="split"><span class="muted">Subtotal:</span><span>${escapeHtml(formatReceiptAmount(subtotal, symbol))}</span></div>
         <div class="split"><span class="muted">Promo (-${promoFreeMonths} mos):</span><span>-${escapeHtml(formatReceiptAmount(discount, symbol))}</span></div>`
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
      .dbl { border-top: 3px double #171717; margin: 6px 0; }
      .div { border-top: 1px dashed #737373; margin: 6px 0; }
      .title { font-size: 13px; font-weight: 900; letter-spacing: 1.5px; }
      .sub { font-size: 10.5px; font-weight: 700; text-transform: uppercase; }
      .small { font-size: 10px; }
      .kv { display: flex; gap: 6px; }
      .kv-label { min-width: 72px; color: #525252; }
      .kv-val { flex: 1; }
      .split { display: flex; justify-content: space-between; gap: 8px; }
      .muted { color: #525252; }
      .total { display: flex; justify-content: space-between; font-size: 12px; font-weight: 900; margin: 2px 0; }
      .tear { text-align: center; font-size: 10px; color: #525252; margin: 10px 0; }
    </style>
  </head>
  <body>
    <div class="dbl"></div>
    <div class="center">
      <div class="title">${systemName}</div>
      ${subName ? `<div class="sub">${subName}</div>` : ""}
      ${assocName ? `<div class="small">${assocName}</div>` : ""}
      <div class="small">Since 1990</div>
      ${address ? `<div class="small">${address}</div>` : ""}
    </div>
    <div class="div"></div>
    <div class="center">
      <div style="font-weight:700;letter-spacing:1px;">OFFICIAL RECEIPT</div>
      <div class="small">Monthly HOA Dues</div>
    </div>
    <div class="div"></div>
    <div class="kv"><span class="kv-label">OR #:</span><strong class="kv-val">${escapeHtml(data.reference_no)}</strong></div>
    <div class="kv"><span class="kv-label">Date:</span><span class="kv-val">${escapeHtml(dateTimeStr)}</span></div>
    <div class="kv"><span class="kv-label">Status:</span><strong class="kv-val">*** ${escapeHtml(data.status.toUpperCase())} ***</strong></div>
    <div class="kv"><span class="kv-label">Channel:</span><span class="kv-val">${channel}</span></div>
    <div class="div"></div>
    <div class="kv"><span class="kv-label">Resident:</span><strong class="kv-val">${residentName}</strong></div>
    <div class="kv"><span class="kv-label">DHSUD-NCR:</span><span class="kv-val">${escapeHtml(data.residence.registration_no)}</span></div>
    <div class="kv"><span class="kv-label">Address:</span><span class="kv-val">${escapeHtml(data.residence.address || "—")}</span></div>
    <div class="kv"><span class="kv-label">Paid By:</span><span class="kv-val">${paidBy}</span></div>
    <div class="div"></div>
    <div>Covered Months (${data.months.length}):</div>
    ${monthsRows}
    ${promoRows}
    <div class="div"></div>
    <div class="total"><span>TOTAL PAID:</span><span>${escapeHtml(formatReceiptAmount(data.amount, symbol))}</span></div>
    <div class="kv"><span class="kv-label">Standing:</span><strong class="kv-val">${standing}</strong></div>
    <div class="kv"><span class="kv-label">Collector:</span><span class="kv-val">${escapeHtml(data.collector_name)}</span></div>
    <div class="div"></div>
    <div class="center" style="font-weight:700;">Homeowner's Copy - Keep Safe</div>
    <div class="dbl"></div>
    <div class="tear">- - - ✂ TEAR HERE (RAFFLE STUB) - - -</div>
    <div class="dbl"></div>
    <div class="center">
      <div style="font-weight:800;">${systemName} EVENT RAFFLE TICKET</div>
      <div class="small">(Quarterly / Fiesta / Xmas)</div>
    </div>
    <div class="div"></div>
    <div class="kv"><span class="kv-label">TICKET #:</span><strong class="kv-val">${escapeHtml(data.reference_no)}</strong></div>
    <div class="kv"><span class="kv-label">Name:</span><strong class="kv-val">${residentName}</strong></div>
    <div class="kv"><span class="kv-label">Address:</span><span class="kv-val">${stubAddress}</span></div>
    <div class="kv"><span class="kv-label">DHSUD-NCR:</span><span class="kv-val">${escapeHtml(data.residence.registration_no)}</span></div>
    <div class="kv"><span class="kv-label">Status:</span><strong class="kv-val">${standing}${isGoodStanding ? " ✓" : ""}</strong></div>
    <div class="kv"><span class="kv-label">Date:</span><span class="kv-val">${escapeHtml(dateOnlyStr)}</span></div>
    <div class="div"></div>
    <div class="center small">
      <div>Drop this stub at the HOA</div>
      <div>Raffle Box during HOA Events.</div>
      <div>Valid for Good Standing only.</div>
    </div>
    <div class="dbl"></div>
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
