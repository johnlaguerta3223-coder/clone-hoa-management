import type { SystemSettings } from "@/lib/system-settings"
import type { TerminalReceiptData } from "@/components/terminal/terminal-receipt"

/**
 * Standard thermal printer BLE GATT service UUIDs.
 * Used on Android POS handhelds (Q5, Q5PRO, Sunmi, ZKC, Senor, POS-58, etc.)
 */
export const CANDIDATE_PRINTER_SERVICES = [
  "000018f0-0000-1000-8000-00805f9b34fb", // Standard Printer Service
  "0000ffe0-0000-1000-8000-00805f9b34fb", // Common Serial / Printer Service (HM-10 / CC2540)
  "e7810a71-73ae-499d-8c15-faa9aef0c3f2", // Common Chinese POS-58 BLE Service
  "49535343-fe7d-4ae5-8fa9-9fafd205e455", // ISSC Transparent UART
  "6e400001-b5a3-f393-e0a9-e50e24dcca9e", // Nordic UART Service (NUS)
  "0000ff00-0000-1000-8000-00805f9b34fb", // Generic POS Service
  "0000fee7-0000-1000-8000-00805f9b34fb", // Chinese BLE Peripherals
]

// In-memory cached Bluetooth device & characteristic for direct printing
let cachedBluetoothDevice: any = null
let cachedBluetoothCharacteristic: any = null

/**
 * Checks if the Web Bluetooth API is supported in the current browser & security context.
 * Note: Web Bluetooth requires HTTPS or localhost in modern browsers.
 */
export function isWebBluetoothSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof navigator !== "undefined" &&
    "bluetooth" in navigator &&
    typeof (navigator as any).bluetooth?.requestDevice === "function"
  )
}

/**
 * Returns the name of the currently connected Bluetooth printer, if any.
 */
export function getConnectedBluetoothPrinterName(): string | null {
  if (
    cachedBluetoothDevice &&
    cachedBluetoothDevice.gatt?.connected &&
    cachedBluetoothCharacteristic
  ) {
    return cachedBluetoothDevice.name || "Bluetooth Thermal Printer"
  }
  return null
}

/**
 * Connects to a nearby or built-in Bluetooth thermal printer using Web Bluetooth.
 * On Q5PRO / POS Steward, the internal printer is often named "InnerPrinter", "Q5_Printer", "POS-58", or "MTP-II".
 */
export async function connectWebBluetoothPrinter(): Promise<{
  success: boolean
  deviceName?: string
  error?: string
}> {
  if (!isWebBluetoothSupported()) {
    return {
      success: false,
      error:
        "Web Bluetooth is not available in this browser. Please ensure you are using Google Chrome and accessing via HTTPS or localhost.",
    }
  }

  try {
    const navBt = (navigator as any).bluetooth

    // Request device with optional candidate printer services
    const device = await navBt.requestDevice({
      acceptAllDevices: true,
      optionalServices: CANDIDATE_PRINTER_SERVICES,
    })

    if (!device) {
      return { success: false, error: "No device selected." }
    }

    const server = await device.gatt.connect()

    // Search for a supported printer service
    let selectedService: any = null
    for (const uuid of CANDIDATE_PRINTER_SERVICES) {
      try {
        selectedService = await server.getPrimaryService(uuid)
        if (selectedService) break
      } catch {
        // Continue trying other candidate services
      }
    }

    if (!selectedService) {
      // Try to discover all primary services
      try {
        const services = await server.getPrimaryServices()
        if (services && services.length > 0) {
          selectedService = services[0]
        }
      } catch {
        // Fallback failed
      }
    }

    if (!selectedService) {
      return {
        success: false,
        error: `Connected to ${device.name || "device"}, but no compatible printer service was discovered.`,
      }
    }

    // Search for writable characteristic
    let writeChar: any = null
    const characteristics = await selectedService.getCharacteristics()
    for (const c of characteristics) {
      if (
        c.properties?.write ||
        c.properties?.writeWithoutResponse ||
        c.properties?.writeWithResponse
      ) {
        writeChar = c
        break
      }
    }

    if (!writeChar) {
      return {
        success: false,
        error: `Connected to ${device.name || "device"}, but no writable printer characteristic was found.`,
      }
    }

    // Cache the device and characteristic
    cachedBluetoothDevice = device
    cachedBluetoothCharacteristic = writeChar

    // Listen for disconnection
    device.addEventListener("gattserverdisconnected", () => {
      cachedBluetoothCharacteristic = null
    })

    return {
      success: true,
      deviceName: device.name || "Bluetooth Thermal Printer",
    }
  } catch (err: any) {
    console.error("Bluetooth connection error:", err)
    return {
      success: false,
      error: err?.message || "Failed to pair with Bluetooth printer.",
    }
  }
}

/**
 * Disconnects the cached Bluetooth thermal printer.
 */
export function disconnectWebBluetoothPrinter(): void {
  try {
    if (cachedBluetoothDevice?.gatt?.connected) {
      cachedBluetoothDevice.gatt.disconnect()
    }
  } catch (e) {
    console.warn("Disconnect error:", e)
  } finally {
    cachedBluetoothDevice = null
    cachedBluetoothCharacteristic = null
  }
}

/**
 * Builds formatted text representation of receipt for 58mm (32 chars) or 80mm (42 chars) thermal paper.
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
  lines.push("\n\n\n\n") // Feed lines for tear-off

  return lines.join("\n")
}

/**
 * Builds binary ESC/POS byte sequence for 58mm / 80mm thermal receipt printers.
 */
export function buildEscPosBytes(
  data: TerminalReceiptData,
  settings?: SystemSettings
): Uint8Array {
  const width = settings?.printer_paper_width === "80mm" ? 42 : 32
  const div = "-".repeat(width)
  const symbol = settings?.currency_symbol || "PHP "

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

  // 1. ESC @: Initialize printer
  bytes.push(0x1b, 0x40)

  // 2. ESC t 0: Character code table PC437
  bytes.push(0x1b, 0x74, 0x00)

  // 3. Header: Center Align (ESC a 1), Bold (ESC E 1)
  bytes.push(0x1b, 0x61, 0x01)
  bytes.push(0x1b, 0x45, 0x01)
  // Double height & width (GS ! 0x11)
  bytes.push(0x1d, 0x21, 0x11)
  writeText((settings?.system_name || "UHVHAI") + "\n")

  // Reset font size (GS ! 0x00)
  bytes.push(0x1d, 0x21, 0x00)
  bytes.push(0x1b, 0x45, 0x00)

  if (settings?.sub_name) writeText(settings.sub_name + "\n")
  if (settings?.association_name) writeText(settings.association_name + "\n")
  if (settings?.address) writeText(settings.address + "\n")
  writeText(div + "\n")

  // Subheader: Bold
  bytes.push(0x1b, 0x45, 0x01)
  writeText("*** OFFICIAL RECEIPT ***\n")
  writeText("Monthly HOA Dues\n")
  bytes.push(0x1b, 0x45, 0x00)
  writeText(div + "\n")

  // 4. Details: Left Align (ESC a 0)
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
  const perMonth = data.months.length ? data.amount / data.months.length : 0
  for (const m of data.months) {
    writeText(
      row(
        `  ${m}`,
        `${symbol}${perMonth.toLocaleString("en-PH", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`
      )
    )
  }
  writeText(row("Period:", data.applicable_period))
  writeText(div + "\n")

  // TOTAL PAID: Bold + Double Height (GS ! 0x01)
  bytes.push(0x1b, 0x45, 0x01)
  bytes.push(0x1d, 0x21, 0x01)
  writeText(
    row(
      "TOTAL PAID:",
      `${symbol}${data.amount.toLocaleString("en-PH", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`
    )
  )
  bytes.push(0x1d, 0x21, 0x00)
  bytes.push(0x1b, 0x45, 0x00)
  writeText(div + "\n")

  writeText(row("Collector:", data.collector_name))
  if (data.notes) {
    writeText(row("Notes:", data.notes))
  }
  writeText(div + "\n")

  // Footer: Center Align
  bytes.push(0x1b, 0x61, 0x01)
  writeText("Thank you for your payment!\n")
  writeText("Please keep this receipt.\n")

  // Feed 4 lines (ESC d 4)
  bytes.push(0x1b, 0x64, 0x04)

  // Paper cut command (GS V 66 0)
  bytes.push(0x1d, 0x56, 0x42, 0x00)

  return new Uint8Array(bytes)
}

/**
 * Streams ESC/POS bytes directly over an active Web Bluetooth GATT connection.
 */
export async function printViaWebBluetooth(
  data: TerminalReceiptData,
  settings?: SystemSettings
): Promise<{ success: boolean; error?: string }> {
  if (!cachedBluetoothCharacteristic) {
    return {
      success: false,
      error: "No Bluetooth thermal printer is currently connected.",
    }
  }

  try {
    const bytes = buildEscPosBytes(data, settings)
    const CHUNK_SIZE = 50 // Safe MTU size for 58mm BLE thermal printers

    for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
      const chunk = bytes.slice(i, i + CHUNK_SIZE)
      if (cachedBluetoothCharacteristic.writeValueWithoutResponse) {
        await cachedBluetoothCharacteristic.writeValueWithoutResponse(chunk)
      } else {
        await cachedBluetoothCharacteristic.writeValue(chunk)
      }
      // Small pause to prevent buffer overrun on older Android 6 Bluetooth controllers
      await new Promise((resolve) => setTimeout(resolve, 20))
    }

    return { success: true }
  } catch (err: any) {
    console.error("Web Bluetooth write error:", err)
    return {
      success: false,
      error: err?.message || "Bluetooth transmission failed.",
    }
  }
}

/**
 * Checks for injected Android Hardware WebView Interfaces.
 * Covers Q5PRO, POS Steward, Sunmi, Intelligence POS, iMin, Telpo, iPOS, and ZKC.
 */
function checkHardwareBridges(
  text: string,
  rawBytes: Uint8Array
): { success: boolean; method: string; bridgeName?: string } | null {
  if (typeof window === "undefined") return null
  const win = window as any

  const candidateNames = [
    // Sunmi / POS Steward / Intelligence POS
    "POSSteward",
    "posSteward",
    "POS_Steward",
    "steward",
    "SunmiBridge",
    "sunmiBridge",
    "SunmiPrinter",
    "sunmiPrinter",
    "sunmi",
    "Sunmi",
    "woyou",
    "Woyou",
    // Generic Android POS bridges
    "AndroidPOS",
    "androidPOS",
    "AndroidPrintBridge",
    "PosPrinter",
    "posPrinter",
    "Printer",
    "printer",
    "POS",
    "pos",
    "IPosPrinter",
    "iposPrinter",
    "RawBT",
    "rawbt",
  ]

  for (const name of candidateNames) {
    const bridge = win[name]
    if (bridge && typeof bridge === "object") {
      try {
        if (typeof bridge.printText === "function") {
          bridge.printText(text)
          if (typeof bridge.lineWrap === "function") bridge.lineWrap(3)
          if (typeof bridge.cutPaper === "function") bridge.cutPaper()
          return { success: true, method: "hardware_bridge", bridgeName: name }
        }
        if (typeof bridge.printOriginalText === "function") {
          bridge.printOriginalText(text)
          return { success: true, method: "hardware_bridge", bridgeName: name }
        }
        if (typeof bridge.sendRawData === "function") {
          bridge.sendRawData(rawBytes)
          return { success: true, method: "hardware_bridge", bridgeName: name }
        }
        if (typeof bridge.printReceipt === "function") {
          bridge.printReceipt(text)
          return { success: true, method: "hardware_bridge", bridgeName: name }
        }
        if (typeof bridge.print === "function") {
          bridge.print(text)
          return { success: true, method: "hardware_bridge", bridgeName: name }
        }
      } catch (err) {
        console.warn(`Bridge ${name} invocation error:`, err)
      }
    }
  }

  return null
}

/**
 * Executes direct thermal printing on POS Steward / Q5PRO Handheld Android Terminals:
 * 1. Checks if a Web Bluetooth thermal printer is actively connected -> streams ESC/POS bytes.
 * 2. Checks for injected Android WebView Hardware Bridges -> calls native print API.
 * 3. Checks if Web Bluetooth is available but not yet paired -> returns request to pair.
 * 4. Falls back to triggerBrowserPrint() so printing never fails.
 */
export async function directPrintTerminal(
  data: TerminalReceiptData,
  settings?: SystemSettings
): Promise<{
  success: boolean
  method: string
  bridgeName?: string
  printerName?: string
  error?: string
  requiresPairing?: boolean
}> {
  if (typeof window === "undefined") {
    return { success: false, method: "ssr" }
  }

  const text = buildReceiptText(data, settings)
  const bytes = buildEscPosBytes(data, settings)

  // 1. Try active Web Bluetooth connection
  if (cachedBluetoothCharacteristic && cachedBluetoothDevice?.gatt?.connected) {
    const btRes = await printViaWebBluetooth(data, settings)
    if (btRes.success) {
      return {
        success: true,
        method: "web_bluetooth",
        printerName: getConnectedBluetoothPrinterName() || "Bluetooth Thermal",
      }
    }
  }

  // 2. Try native Android WebView Hardware Bridge
  const bridgeRes = checkHardwareBridges(text, bytes)
  if (bridgeRes) {
    return bridgeRes
  }

  // 3. If Web Bluetooth is supported by browser but not paired yet, flag it
  if (isWebBluetoothSupported() && !cachedBluetoothCharacteristic) {
    return {
      success: false,
      method: "bluetooth_not_paired",
      requiresPairing: true,
      error:
        "No direct hardware bridge found. Pair the Q5PRO built-in Bluetooth printer to enable zero-dialog direct printing.",
    }
  }

  // 4. Final Fallback: Instant Browser Print (window.print())
  const printRes = triggerBrowserPrint()
  return {
    success: printRes.success,
    method: "browser_print_fallback",
  }
}

/**
 * Triggers standard browser printing with @media print styling.
 * This is verified to work on the Q5PRO Android 6.0 terminal via Android Print Spooler.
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
