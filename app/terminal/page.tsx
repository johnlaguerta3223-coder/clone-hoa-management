import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { TerminalClient, type TerminalResidence } from "./client"
import {
  currentBillingMonthLabel,
  effectiveCollectorStatus,
  summarizeResidenceDues,
} from "@/lib/collector-status"
import { getAdminDatabase } from "@/lib/firebase-admin"
import { requireSession } from "@/lib/session"
import { loadSystemSettings } from "@/lib/system-settings"
import { loadResidences } from "@/lib/workspace-data"

export const metadata: Metadata = {
  title: "Collector Terminal | UHVHAI HOA",
}

export default async function TerminalPage() {
  const session = await requireSession()
  if (session.role !== 4) redirect("/dashboard")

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
        .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
        .map((s) => s.trim())
    : []

  // Keep all active residences available so any collector can search & collect
  // across the entire village if another collector is absent.
  const residences = residencesRaw.filter((item) => item.is_deleted === 0)
  const currentMonth = currentBillingMonthLabel()

  const terminalResidences: TerminalResidence[] = residences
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

  return (
    <TerminalClient
      residences={terminalResidences}
      assignedStreets={assignedStreets}
      currentMonth={currentMonth}
      collectorName={session.name || session.email}
      collectorEmail={session.email}
      systemSettings={settings}
    />
  )
}
