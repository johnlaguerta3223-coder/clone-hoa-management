import type { Incident } from "@/lib/workspace"
export const DEFAULT_OFFENSE_ACTIONS = [
  "Verbal warning or counseling; record the offense.",
  "Written warning and a meeting with the adviser or prefect.",
  "Parent notification or another action allowed by the school handbook.",
  "Referral to school administration for review under the school handbook.",
] as const
export type OffensePolicy = { actions: string[] }
export function isOpenCase(report: Pick<Incident, "status">) {
  return report.status !== "Resolved" && report.status !== "Dismissed"
}
export function isConfirmedOffense(report: Incident) {
  return (
    report.status === "Resolved" &&
    report.offense_confirmed === true &&
    Boolean(report.suspect_id)
  )
}
// Number confirmed incidents per student and incident type, in incident-date order.
// Deriving the sequence avoids duplicate numbers from concurrent reviews.
export function numberOffenses(reports: Incident[]): Incident[] {
  const counts = new Map<string, number>()
  const numbers = new Map<string, number>()
  const ordered = reports
    .filter(isConfirmedOffense)
    .sort(
      (a, b) =>
        (Date.parse(a.occurred_at) || a.created_at) -
          (Date.parse(b.occurred_at) || b.created_at) ||
        a.created_at - b.created_at ||
        a.id.localeCompare(b.id)
    )
  for (const report of ordered) {
    const key = JSON.stringify([
      report.suspect_id,
      report.type.trim().toLowerCase(),
    ])
    const number = (counts.get(key) || 0) + 1
    counts.set(key, number)
    numbers.set(report.id, number)
  }
  return reports.map((report) => ({
    ...report,
    offense_number: numbers.get(report.id) ?? 0,
  }))
}
export function suggestedOffenseAction(number: number, policy: OffensePolicy) {
  return (
    policy.actions[Math.min(Math.max(number, 1), 4) - 1] ||
    DEFAULT_OFFENSE_ACTIONS[Math.min(Math.max(number, 1), 4) - 1]
  )
}
