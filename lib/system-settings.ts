import { getAdminDatabase } from "@/lib/firebase-admin"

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
  currency_symbol: "₱",
}

export async function loadSystemSettings(): Promise<SystemSettings> {
  try {
    const db = getAdminDatabase()
    const snapshot = await db.ref("system_settings").get()
    const val = snapshot.val() as Partial<SystemSettings> | null
    if (!val || typeof val !== "object") return DEFAULT_SYSTEM_SETTINGS
    return {
      ...DEFAULT_SYSTEM_SETTINGS,
      ...val,
    }
  } catch (error) {
    console.error("Failed to load system settings:", error)
    return DEFAULT_SYSTEM_SETTINGS
  }
}
