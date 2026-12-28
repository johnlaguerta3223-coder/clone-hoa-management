import { randomUUID } from "node:crypto"
import { z } from "zod"
import { getAdminDatabase } from "@/lib/firebase-admin"
import { HOA_MONTHLY_DUES_RATE } from "@/lib/hoa-masterlist"
import { sendPaymentConfirmationEmail } from "@/lib/mail"
import { getCurrentSession } from "@/lib/session"
import type { PaymentStatus } from "@/lib/workspace"

export const runtime = "nodejs"

const confirmSchema = z.object({
  session_id: z.string().trim().min(1, "Checkout session ID is required."),
})

export async function POST(request: Request) {
  try {
    const session = await getCurrentSession()
    if (!session) {
      return Response.json({ error: "Please sign in first." }, { status: 401 })
    }

    const { session_id } = confirmSchema.parse(await request.json())
    const db = getAdminDatabase()
    const chkSnap = await db.ref(`online_checkout_sessions/${session_id}`).get()
    const chk = chkSnap.val() as {
      id: string
      mode: "paymongo" | "sandbox"
      paymongo_id?: string
      residence_id: string
      residence_name: string
      applicable_period: string
      amount: number
      amount_due?: number
      method: string
      gateway_ref: string
      user_id: string
      user_name: string
      completed?: boolean
      receipt_no?: string
      reference_no?: string
      status?: PaymentStatus
    } | null

    if (!chk) {
      return Response.json(
        { error: "Online payment session not found." },
        { status: 404 }
      )
    }

    if (session.role === 5 && chk.user_id !== session.userId) {
      return Response.json(
        { error: "You cannot confirm another user's payment session." },
        { status: 403 }
      )
    }

    // Idempotent return if already completed
    if (chk.completed) {
      return Response.json({
        success: true,
        already_completed: true,
        receipt_no: chk.receipt_no,
        reference_no: chk.reference_no,
        status: chk.status || "Paid",
      })
    }

    // If PayMongo checkout was used, verify live/test session payment status
    if (chk.mode === "paymongo" && chk.paymongo_id) {
      const paymongoSecret = process.env.PAYMONGO_SECRET_KEY?.trim()
      if (paymongoSecret) {
        const pmRes = await fetch(
          `https://api.paymongo.com/v1/checkout_sessions/${chk.paymongo_id}`,
          {
            headers: {
              Authorization: `Basic ${Buffer.from(`${paymongoSecret}:`).toString("base64")}`,
            },
          }
        )
        if (pmRes.ok) {
          const pmJson = (await pmRes.json()) as {
            data?: {
              attributes?: {
                payment_intent?: { attributes?: { status?: string } }
                payments?: unknown[]
              }
            }
          }
          const piStatus =
            pmJson.data?.attributes?.payment_intent?.attributes?.status
          const hasPayments =
            Array.isArray(pmJson.data?.attributes?.payments) &&
            pmJson.data.attributes.payments.length > 0
          if (piStatus !== "succeeded" && !hasPayments) {
            return Response.json(
              { error: "Online payment has not been completed yet." },
              { status: 400 }
            )
          }
        }
      }
    }

    const resSnap = await db.ref(`residences/${chk.residence_id}`).get()
    const residence = resSnap.val() as Record<string, unknown> | null
    if (!residence) {
      return Response.json(
        { error: "Linked household record not found." },
        { status: 404 }
      )
    }

    const now = Date.now()
    const todayIso = new Date(now).toLocaleDateString("en-CA", {
      timeZone: "Asia/Manila",
    })
    const dateStamp = todayIso.replaceAll("-", "")
    const paymentId = `pay_${now}_${randomUUID().slice(0, 6)}`
    const logId = `log_${now}_${randomUUID().slice(0, 6)}`
    const receiptNo = `ER-${dateStamp}-${randomUUID().slice(0, 6).toUpperCase()}`
    const amountDue = chk.amount_due ?? HOA_MONTHLY_DUES_RATE
    const resolvedStatus: PaymentStatus =
      chk.amount < amountDue ? "Partially Paid" : "Paid"
    const gatewayLabel = `Online Payment (${chk.method}${chk.mode === "sandbox" ? " — Sandbox" : ""})`
    const notes = `Auto-verified via ${gatewayLabel} · Ref ${chk.gateway_ref} (E-Receipt ${receiptNo})`

    const snapshotData = {
      reference_no: chk.gateway_ref,
      description: `Monthly HOA Dues (${chk.method})`,
      applicable_period: chk.applicable_period,
      amount: chk.amount,
      paid_at: todayIso,
      status: resolvedStatus,
      notes,
    }

    await db.ref().update({
      [`residences/${chk.residence_id}/payments/${paymentId}`]: {
        ...snapshotData,
        receipt_no: receiptNo,
        amount_due: amountDue,
        period_from: chk.applicable_period,
        period_to: chk.applicable_period,
        payment_channel: "Online Payment (GCash / QR Ph)",
        paid_by: residence.ownership === "Tenant" ? "Tenant" : "Owner",
        payer_name: chk.residence_name,
        source: chk.mode === "paymongo" ? "paymongo_online" : "sandbox_online",
        proof_reference: chk.gateway_ref,
        added_by: chk.user_name,
        approved_by: gatewayLabel,
        approved_at: now,
        created_at: now,
        logs: {
          [logId]: {
            action: "Approved",
            actor_name: gatewayLabel,
            actor_id: session.userId,
            created_at: now,
            summary: `Online payment auto-verified (${chk.method}) for ${chk.applicable_period} — E-Receipt ${receiptNo}`,
            data: snapshotData,
          },
        },
      },
      [`residences/${chk.residence_id}/logs/${logId}`]: {
        action: "Online Payment Verified",
        details: `Auto-verified ${chk.method} payment (${chk.gateway_ref}) for ${chk.applicable_period} — PHP ${chk.amount.toLocaleString("en-PH", { minimumFractionDigits: 2 })} [${resolvedStatus}, E-Receipt ${receiptNo}].`,
        actor_name: chk.user_name,
        actor_id: session.userId,
        created_at: now,
      },
      [`residences/${chk.residence_id}/updated_at`]: now,
      [`residences/${chk.residence_id}/updated_by`]: session.userId,
      [`online_checkout_sessions/${session_id}/completed`]: true,
      [`online_checkout_sessions/${session_id}/completed_at`]: now,
      [`online_checkout_sessions/${session_id}/receipt_no`]: receiptNo,
      [`online_checkout_sessions/${session_id}/reference_no`]: chk.gateway_ref,
      [`online_checkout_sessions/${session_id}/status`]: resolvedStatus,
    })

    const recipientEmail = String(residence.email ?? "").trim()
    if (recipientEmail) {
      sendPaymentConfirmationEmail({
        email: recipientEmail,
        homeownerName: chk.residence_name,
        period: chk.applicable_period,
        amount: chk.amount,
        status: resolvedStatus,
        receiptNo,
        verifiedBy: gatewayLabel,
      }).catch((err) => {
        console.warn("Skipped online payment email:", err?.message)
      })
    }

    return Response.json({
      success: true,
      receipt_no: receiptNo,
      reference_no: chk.gateway_ref,
      status: resolvedStatus,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: error.issues[0]?.message || "Invalid confirmation request." },
        { status: 400 }
      )
    }
    console.error("Online payment confirmation failed", error)
    return Response.json(
      { error: "Unable to confirm online payment." },
      { status: 500 }
    )
  }
}
