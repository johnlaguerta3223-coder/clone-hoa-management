import { z } from "zod"
import { getAdminDatabase } from "@/lib/firebase-admin"
import { getCurrentSession } from "@/lib/session"

export const runtime = "nodejs"

export type HoaPaymentQrConfig = {
  qr_image: string
  account_name: string
  account_number: string
  channel_label: string
  instructions: string
  updated_by?: string
  updated_at?: number
}

const qrConfigSchema = z.object({
  qr_image: z
    .string()
    .trim()
    .min(20, "Please upload a valid QR Ph / GCash QR image.")
    .max(900_000, "QR image is too large. Please upload an image under 650 KB."),
  account_name: z
    .string()
    .trim()
    .min(2, "Account name is required.")
    .max(120),
  account_number: z.string().trim().max(60).optional().default(""),
  channel_label: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .optional()
    .default("GCash / QR Ph (All PH Banks & E-Wallets)"),
  instructions: z
    .string()
    .trim()
    .max(400)
    .optional()
    .default(
      "Scan this QR code using GCash, Maya, or any QR Ph banking app. After paying, enter your Reference No. and upload your payment screenshot for Treasurer verification."
    ),
})

export async function GET() {
  const session = await getCurrentSession()
  if (!session) {
    return Response.json({ error: "Please sign in first." }, { status: 401 })
  }

  const db = getAdminDatabase()
  const snap = await db.ref("hoa_payment_qr").get()
  const val = snap.val() as HoaPaymentQrConfig | null
  return Response.json(
    { qr: val && val.qr_image ? val : null },
    { headers: { "Cache-Control": "no-store" } }
  )
}

export async function POST(request: Request) {
  try {
    const session = await getCurrentSession()
    if (!session || (session.role !== 1 && session.role !== 3)) {
      return Response.json(
        {
          error:
            "Only the HOA President or Treasurer can update the official payment QR code.",
        },
        { status: 403 }
      )
    }

    const input = qrConfigSchema.parse(await request.json())
    const now = Date.now()
    const payload: HoaPaymentQrConfig = {
      qr_image: input.qr_image,
      account_name: input.account_name,
      account_number: input.account_number,
      channel_label: input.channel_label,
      instructions: input.instructions,
      updated_by: session.name || session.email,
      updated_at: now,
    }

    const db = getAdminDatabase()
    await db.ref("hoa_payment_qr").set(payload)

    return Response.json({ success: true, qr: payload })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: error.issues[0]?.message || "Check the QR settings fields." },
        { status: 400 }
      )
    }
    console.error("Save HOA QR config failed", error)
    return Response.json(
      { error: "Unable to save payment QR code." },
      { status: 500 }
    )
  }
}
