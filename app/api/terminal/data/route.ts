import {
  currentBillingMonthLabel,
  effectiveCollectorStatus,
  summarizeResidenceDues,
} from "@/lib/collector-status"
import { getAdminDatabase } from "@/lib/firebase-admin"
import { loadSystemSettings } from "@/lib/system-settings"
import { authenticateCollectorRequest } from "@/lib/terminal-auth"
import { loadResidences } from "@/lib/workspace-data"

export const runtime = "nodejs"

/**
 * Returns the exact Collector Terminal bootstrap payload used by /terminal
 * so the React Native collector app displays identical data and output.
 */
export async function GET(request: Request) {
  try {
    const auth = await authenticateCollectorRequest(request, {
      requireSameOriginForCookie: false,
      forbiddenMessage: "Only collector accounts can access the terminal.",
    })
    if (!auth.ok) {
      return Response.json({ error: auth.error }, { status: auth.status })
    }

    const { session } = auth
    const [residencesRaw, settings, assignedStreetsSnap] = await Promise.all([
      loadResidences(session.role),
      loadSystemSettings(),
      getAdminDatabase()
        .ref(`accounts/${session.userId}/assigned_streets`)
        .get()
        .catch(() => null),
    ])

    const rawAssigned = assignedStreetsSnap?.val()
    const assignedStreets = Array.isArray(rawAssigned)
      ? rawAssigned
          .filter(
            (s): s is string => typeof s === "string" && s.trim().length > 0
          )
          .map((s) => s.trim().toLowerCase())
      : []

    const residences = residencesRaw.filter((item) => {
      if (item.is_deleted !== 0) return false
      if (assignedStreets.length > 0) {
        return assignedStreets.includes((item.street ?? "").trim().toLowerCase())
      }
      return true
    })
    const currentMonth = currentBillingMonthLabel()

    const terminalResidences = residences
      .map((res) => {
        const dues = summarizeResidenceDues(res.payments ?? [], currentMonth)
        const record = res.collector_status ?? null
        const effective = effectiveCollectorStatus(record, dues)

        return {
          id: res.id,
          registration_no: res.registration_no,
          name: res.name,
          street: res.street,
          house_number: res.house_number,
          blk: res.blk,
          lot: res.lot,
          subdivision: res.subdivision,
          barangay: res.barangay,
          ownership: res.ownership || "Owner",
          active: res.active,
          paid_months: dues.paid_months,
          pending_months: dues.pending_months,
          overdue_months: dues.overdue_months,
          previous_month: dues.previous_month,
          previous_month_unpaid: dues.previous_month_unpaid,
          collector_status: record,
          status: effective.status,
          status_is_manual: effective.manual,
        }
      })
      .sort((a, b) => a.name.localeCompare(b.name))

    return Response.json({
      residences: terminalResidences,
      currentMonth,
      collectorName: session.name || session.email,
      collectorEmail: session.email,
      systemSettings: settings,
    })
  } catch (error) {
    console.error("Unable to load terminal data", error)
    return Response.json(
      { error: "Unable to load terminal data. Please try again." },
      { status: 500 }
    )
  }
}
