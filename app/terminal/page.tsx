import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { TerminalClient, type TerminalResidence } from "./client"
import { monthsCoveredByPayment, sortMonths } from "@/lib/payment-months"
import { requireSession } from "@/lib/session"
import { loadSystemSettings } from "@/lib/system-settings"
import { loadResidences } from "@/lib/workspace-data"

export const metadata: Metadata = {
  title: "Collector Terminal | UHVHAI HOA",
}

export default async function TerminalPage() {
  const session = await requireSession()
  if (session.role !== 3) redirect("/dashboard")

  const [residencesRaw, settings] = await Promise.all([
    loadResidences(session.role),
    loadSystemSettings(),
  ])

  const residences = residencesRaw.filter((item) => item.is_deleted === 0)

  const terminalResidences: TerminalResidence[] = residences
    .map((res) => {
      const paid = new Set<string>()
      const pending = new Set<string>()
      for (const payment of res.payments ?? []) {
        const target = payment.status === "Paid" ? paid : pending
        for (const month of monthsCoveredByPayment(payment)) target.add(month)
      }
      for (const month of paid) pending.delete(month)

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
        paid_months: sortMonths([...paid]),
        pending_months: sortMonths([...pending]),
      }
    })
    .sort((a, b) => a.name.localeCompare(b.name))

  return (
    <TerminalClient
      residences={terminalResidences}
      collectorName={session.name || session.email}
      collectorEmail={session.email}
      systemSettings={settings}
    />
  )
}
