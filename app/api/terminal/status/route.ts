import { randomUUID } from "node:crypto"
import { z } from "zod"
import {
  COLLECTOR_STATUS_VALUES,
  currentBillingMonthLabel,
  parseCollectorStatusRecord,
  type CollectorStatusRecord,
} from "@/lib/collector-status"
import { getAdminDatabase } from "@/lib/firebase-admin"
import { authenticateCollectorRequest } from "@/lib/terminal-auth"

export const runtime = "nodejs"

const collectorStatusSchema = z.object({
  residence_id: z.string().trim().min(1, "Select a residence."),
  status: z.enum(COLLECTOR_STATUS_VALUES, {
    error: "Select a valid status.",
  }),
  notes: z.string().trim().max(300, "Notes must be 300 characters or less.").optional().default(""),
})

/** Collector sets the visit / collection status and notes of a residence. */
export async function POST(request: Request) {
  try {
    const auth = await authenticateCollectorRequest(request, {
      forbiddenMessage: "Only collector accounts can set the residence status.",
    })
    if (!auth.ok) {
      return Response.json({ error: auth.error }, { status: auth.status })
    }
    const { session } = auth

    const parsed = collectorStatusSchema.safeParse(
      await request.json().catch(() => null)
    )
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid status details." },
        { status: 400 }
      )
    }
    const input = parsed.data

    const db = getAdminDatabase()
    const residenceRef = db.ref(`residences/${input.residence_id}`)
    const residence = (await residenceRef.get()).val() as Record<
      string,
      unknown
    > | null
    if (
      !residence ||
      residence.is_deleted === 1 ||
      residence.is_deleted === true
    ) {
      return Response.json({ error: "Residence not found." }, { status: 404 })
    }

    const previous = parseCollectorStatusRecord(residence.collector_status)
    const now = Date.now()
    const logId = `cstat_${now}_${randomUUID().slice(0, 6)}`
    const collectorName = session.name || session.email
    const record: CollectorStatusRecord = {
      status: input.status,
      notes: input.notes,
      month: currentBillingMonthLabel(new Date(now)),
      updated_at: now,
      updated_by_id: session.userId,
      updated_by_name: collectorName,
    }

    await residenceRef.update({
      collector_status: record,
      [`collector_status_logs/${logId}`]: {
        ...record,
        previous_status: previous?.status ?? "",
      },
      [`logs/${logId}`]: {
        action: "Collector Status Updated",
        details: `Status set to "${record.status}" for ${record.month}${
          previous?.status ? ` (was "${previous.status}")` : ""
        } by ${collectorName}.${record.notes ? ` Notes: ${record.notes}` : ""}`,
        actor_name: collectorName,
        actor_id: session.userId,
        created_at: now,
      },
      updated_at: now,
      updated_by: session.userId,
    })

    return Response.json({ success: true, collector_status: record })
  } catch (error) {
    console.error("Unable to update collector status", error)
    return Response.json(
      { error: "Unable to update status. Please try again." },
      { status: 500 }
    )
  }
}
