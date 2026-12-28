import { randomUUID } from "node:crypto"
import { z } from "zod"
import { getAdminDatabase } from "@/lib/firebase-admin"
import { HOA_MONTHLY_DUES_RATE } from "@/lib/hoa-masterlist"
import { getCurrentSession } from "@/lib/session"

export const runtime = "nodejs"

const checkoutSchema = z.object({
  residence_id: z.string().trim().min(1, "Household ID is required."),
  applicable_period: z
    .string()
    .trim()
    .min(3, "Billing month/period is required.")
    .max(120),
  amount: z.coerce.number().positive("Amount must be greater than 0."),
  method: z.enum(["GCash", "Maya", "QR Ph"]).default("QR Ph"),
})

export async function POST(request: Request) {
  try {
    const session = await getCurrentSession()
    if (!session) {
      return Response.json({ error: "Please sign in first." }, { status: 401 })
    }
    if (session.role === 4) {
      return Response.json(
        { error: "Collectors record field payments via Collector Daily List." },
        { status: 403 }
      )
    }

    const input = checkoutSchema.parse(await request.json())
    const db = getAdminDatabase()
    const resSnap = await db.ref(`residences/${input.residence_id}`).get()
    const residence = resSnap.val() as Record<string, unknown> | null

    if (
      !residence ||
      residence.is_deleted === 1 ||
      residence.is_deleted === true
    ) {
      return Response.json(
        { error: "Household record not found." },
        { status: 404 }
      )
    }

    if (session.role === 5) {
      const ownsRecord =
        residence.account_id === session.userId ||
        (typeof residence.email === "string" &&
          session.email &&
          residence.email.toLowerCase() === session.email.toLowerCase()) ||
        String(residence.name ?? "").trim().toLowerCase() ===
          session.name.trim().toLowerCase()
      if (!ownsRecord) {
        return Response.json(
          { error: "You can only pay dues for your own household." },
          { status: 403 }
        )
      }
    }

    const now = Date.now()
    const sessionId = `chk_${now}_${randomUUID().slice(0, 8)}`
    const prefix =
      input.method === "GCash"
        ? "GCASH"
        : input.method === "Maya"
          ? "MAYA"
          : "QRPH"
    const gatewayRef = `${prefix}-${new Date(now).toISOString().slice(0, 10).replaceAll("-", "")}-${randomUUID().slice(0, 6).toUpperCase()}`
    const residenceName = String(residence.name ?? "Homeowner").trim()

    const paymongoSecret = process.env.PAYMONGO_SECRET_KEY?.trim()
    if (paymongoSecret) {
      const origin =
        process.env.APP_URL?.trim().replace(/\/$/, "") ||
        new URL(request.url).origin
      const methodMap: Record<typeof input.method, string[]> = {
        GCash: ["gcash", "qrph", "paymaya"],
        Maya: ["paymaya", "qrph", "gcash"],
        "QR Ph": ["qrph", "gcash", "paymaya"],
      }
      const pmRes = await fetch(
        "https://api.paymongo.com/v1/checkout_sessions",
        {
          method: "POST",
          headers: {
            Authorization: `Basic ${Buffer.from(`${paymongoSecret}:`).toString("base64")}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            data: {
              attributes: {
                send_email_receipt: true,
                show_description: true,
                show_line_items: true,
                description: `UHVHAI HOA Monthly Dues — ${input.applicable_period}`,
                line_items: [
                  {
                    currency: "PHP",
                    amount: Math.round(input.amount * 100),
                    name: `UHVHAI Monthly Dues (${input.applicable_period})`,
                    quantity: 1,
                  },
                ],
                payment_method_types: methodMap[input.method],
                reference_number: gatewayRef,
                success_url: `${origin}/payment-record?online_session=${sessionId}`,
                cancel_url: `${origin}/payment-record`,
              },
            },
          }),
        }
      )

      if (pmRes.ok) {
        const pmJson = (await pmRes.json()) as {
          data?: { id?: string; attributes?: { checkout_url?: string } }
        }
        const checkoutUrl = pmJson.data?.attributes?.checkout_url
        const paymongoId = pmJson.data?.id
        if (checkoutUrl && paymongoId) {
          await db.ref(`online_checkout_sessions/${sessionId}`).set({
            id: sessionId,
            mode: "paymongo",
            paymongo_id: paymongoId,
            residence_id: input.residence_id,
            residence_name: residenceName,
            applicable_period: input.applicable_period,
            amount: input.amount,
            amount_due: HOA_MONTHLY_DUES_RATE,
            method: input.method,
            gateway_ref: gatewayRef,
            user_id: session.userId,
            user_name: session.name || session.email,
            completed: false,
            created_at: now,
          })
          return Response.json({
            mode: "paymongo",
            session_id: sessionId,
            checkout_url: checkoutUrl,
            gateway_ref: gatewayRef,
          })
        }
      }
    }

    // Built-in Sandbox / Evaluation Gateway (zero-cost thesis mode, instant PayMongo-ready swap)
    await db.ref(`online_checkout_sessions/${sessionId}`).set({
      id: sessionId,
      mode: "sandbox",
      residence_id: input.residence_id,
      residence_name: residenceName,
      applicable_period: input.applicable_period,
      amount: input.amount,
      amount_due: HOA_MONTHLY_DUES_RATE,
      method: input.method,
      gateway_ref: gatewayRef,
      user_id: session.userId,
      user_name: session.name || session.email,
      completed: false,
      created_at: now,
    })

    return Response.json({
      mode: "sandbox",
      session_id: sessionId,
      gateway_ref: gatewayRef,
      method: input.method,
      amount: input.amount,
      applicable_period: input.applicable_period,
      residence_name: residenceName,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: error.issues[0]?.message || "Invalid payment details." },
        { status: 400 }
      )
    }
    console.error("Online checkout initialization failed", error)
    return Response.json(
      { error: "Unable to start online payment checkout." },
      { status: 500 }
    )
  }
}
