import { z } from "zod"
import { getAdminDatabase } from "@/lib/firebase-admin"
import { getCurrentSession } from "@/lib/session"
import {
  DEFAULT_SYSTEM_SETTINGS,
  loadSystemSettings,
  type SystemSettings,
} from "@/lib/system-settings"

export const runtime = "nodejs"

export async function GET() {
  try {
    const session = await getCurrentSession()
    if (!session) {
      return Response.json({ error: "Please sign in again." }, { status: 401 })
    }
    const settings = await loadSystemSettings()
    return Response.json({ success: true, settings })
  } catch (error) {
    return Response.json({ error: "Failed to load settings" }, { status: 500 })
  }
}

const updateSettingsSchema = z.object({
  system_name: z.string().trim().min(1).max(100),
  sub_name: z.string().trim().max(150).optional().default(""),
  association_name: z.string().trim().max(150).optional().default(""),
  address: z.string().trim().max(250).optional().default(""),
  printer_type: z.enum([
    "browser",
    "escpos_bluetooth",
    "escpos_usb",
    "escpos_network",
  ]),
  printer_target: z.string().trim().max(100).optional().default(""),
  printer_paper_width: z.enum(["58mm", "80mm"]).default("58mm"),
  auto_direct_print: z.boolean().default(true),
  currency_symbol: z.string().trim().max(5).default("PHP"),
})

export async function PATCH(request: Request) {
  try {
    const session = await getCurrentSession()
    if (!session || session.role !== 1) {
      return Response.json(
        { error: "Only Root accounts can configure system and printer settings." },
        { status: 403 }
      )
    }

    const json = await request.json().catch(() => null)
    const parsed = updateSettingsSchema.safeParse(json)
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid settings" },
        { status: 400 }
      )
    }

    const db = getAdminDatabase()
    const now = Date.now()
    const updated = {
      ...parsed.data,
      updated_at: now,
      updated_by: session.userId,
    }

    await db.ref("system_settings").update(updated)
    return Response.json({ success: true, settings: updated })
  } catch (error) {
    console.error("Failed to update system settings:", error)
    return Response.json(
      { error: "Unable to save system settings." },
      { status: 500 }
    )
  }
}
