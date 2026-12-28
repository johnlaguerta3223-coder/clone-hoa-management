import { randomUUID } from "node:crypto"
import { z } from "zod"
import { summarizeResidenceDues } from "@/lib/collector-status"
import { getAdminDatabase } from "@/lib/firebase-admin"
import { HOA_MONTHLY_DUES_RATE } from "@/lib/hoa-masterlist"
import { getCurrentSession } from "@/lib/session"

export const runtime = "nodejs"

const remindSchema = z.object({
  month: z.string().trim().min(3, "Billing month is required.").max(40),
  due_date: z.string().trim().min(4, "Due date is required.").max(40),
  message: z.string().trim().max(400).optional().default(""),
})

export async function POST(request: Request) {
  try {
    const session = await getCurrentSession()
    if (!session || (session.role !== 1 && session.role !== 3)) {
      return Response.json(
        {
          error:
            "Only the HOA President or Treasurer can send payment reminders.",
        },
        { status: 403 }
      )
    }

    const input = remindSchema.parse(await request.json())
    const db = getAdminDatabase()
    const snap = await db.ref("residences").get()
    const residences = (snap.val() ?? {}) as Record<
      string,
      Record<string, unknown>
    >

    const now = Date.now()
    const actorName = session.name || session.email
    const updates: Record<string, unknown> = {}

    let remindedCount = 0
    let skippedPaid = 0
    let skippedExempt = 0

    for (const [resId, raw] of Object.entries(residences)) {
      if (!raw || typeof raw !== "object") continue
      if (raw.is_deleted === 1 || raw.is_deleted === true) continue
      if (raw.active === false) continue

      if (raw.dues_exempt === true) {
        skippedExempt += 1
        continue
      }

      const rawPayments =
        raw.payments && typeof raw.payments === "object"
          ? Object.values(raw.payments as Record<string, Record<string, unknown>>)
          : []
      const dues = summarizeResidenceDues(rawPayments, input.month)
      if (dues.current_month_paid) {
        skippedPaid += 1
        continue
      }

      const unpaidMonths = dues.overdue_months.length + 1
      const estBalance = unpaidMonths * HOA_MONTHLY_DUES_RATE
      const reminderId = `rem_${now}_${randomUUID().slice(0, 6)}`
      const logId = `log_${now}_${randomUUID().slice(0, 6)}`

      const reminderMessage =
        input.message ||
        `Reminder: Your ${input.month} HOA monthly dues (PHP ${HOA_MONTHLY_DUES_RATE.toFixed(2)}) is due on ${input.due_date}. Estimated balance: PHP ${estBalance.toFixed(2)}. Pay online via GCash/QR Ph, upload proof of payment, or settle via HOA Collector/Office.`

      updates[`residences/${resId}/reminders/${reminderId}`] = {
        month: input.month,
        due_date: input.due_date,
        balance: estBalance,
        message: reminderMessage,
        sent_by: actorName,
        sent_at: now,
      }
      updates[`residences/${resId}/logs/${logId}`] = {
        action: "Payment Reminder Sent",
        details: `Sent timely dues reminder for ${input.month} (Due: ${input.due_date}, Est. Balance: PHP ${estBalance.toFixed(2)}).`,
        actor_name: actorName,
        actor_id: session.userId,
        created_at: now,
      }
      remindedCount += 1
    }

    if (remindedCount > 0) {
      await db.ref().update(updates)
    }

    return Response.json({
      success: true,
      month: input.month,
      reminded_count: remindedCount,
      skipped_paid: skippedPaid,
      skipped_exempt: skippedExempt,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: error.issues[0]?.message || "Invalid reminder settings." },
        { status: 400 }
      )
    }
    console.error("Send payment reminders failed", error)
    return Response.json(
      { error: "Unable to send payment reminders." },
      { status: 500 }
    )
  }
}
