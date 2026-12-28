import { randomUUID } from "node:crypto"
import { z } from "zod"
import { getAdminDatabase } from "@/lib/firebase-admin"
import { HOA_MONTHLY_DUES_RATE } from "@/lib/hoa-masterlist"
import { getCurrentSession } from "@/lib/session"

export const runtime = "nodejs"

const generateBillingSchema = z.object({
  month: z.string().trim().min(3, "Billing month is required.").max(40),
  amount_due: z.coerce
    .number()
    .positive("Monthly dues rate must be greater than 0.")
    .default(HOA_MONTHLY_DUES_RATE),
  due_date: z.string().trim().min(4, "Due date is required.").max(40),
})

function normalizeMonthKey(month: string): string {
  return month
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
}

export async function POST(request: Request) {
  try {
    const session = await getCurrentSession()
    if (!session || (session.role !== 1 && session.role !== 3)) {
      return Response.json(
        {
          error:
            "Only the HOA President or Treasurer can generate monthly dues.",
        },
        { status: 403 }
      )
    }

    const body = await request.json()
    const input = generateBillingSchema.parse(body)
    const billKey = `bill_${normalizeMonthKey(input.month)}`
    const now = Date.now()
    const actorName = session.name || session.email

    const db = getAdminDatabase()
    const snap = await db.ref("residences").get()
    const residences = (snap.val() ?? {}) as Record<
      string,
      Record<string, unknown>
    >

    const updates: Record<string, unknown> = {}
    let generatedCount = 0
    let skippedExempt = 0
    let skippedExisting = 0

    for (const [resId, raw] of Object.entries(residences)) {
      if (!raw || typeof raw !== "object") continue
      if (raw.is_deleted === 1 || raw.is_deleted === true) continue
      if (raw.active === false) continue

      if (raw.dues_exempt === true) {
        skippedExempt += 1
        continue
      }

      const existingBills =
        raw.bills && typeof raw.bills === "object"
          ? (raw.bills as Record<string, unknown>)
          : {}
      if (existingBills[billKey]) {
        skippedExisting += 1
        continue
      }

      const logId = `log_${now}_${randomUUID().slice(0, 6)}`
      updates[`residences/${resId}/bills/${billKey}`] = {
        month: input.month,
        amount_due: input.amount_due,
        due_date: input.due_date,
        generated_at: now,
        generated_by: actorName,
      }
      updates[`residences/${resId}/logs/${logId}`] = {
        action: "Monthly Dues Generated",
        details: `Auto-generated ${input.month} monthly dues (PHP ${input.amount_due.toFixed(2)}, due ${input.due_date}).`,
        actor_name: actorName,
        actor_id: session.userId,
        created_at: now,
      }
      generatedCount += 1
    }

    if (generatedCount > 0) {
      await db.ref().update(updates)
    }

    return Response.json({
      success: true,
      month: input.month,
      generated: generatedCount,
      skipped_existing: skippedExisting,
      skipped_exempt: skippedExempt,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: error.issues[0]?.message || "Invalid billing parameters." },
        { status: 400 }
      )
    }
    console.error("Generate monthly billing failed", error)
    return Response.json(
      { error: "Unable to generate monthly dues." },
      { status: 500 }
    )
  }
}
