import type { AccessRole } from "@/lib/access-control"
import type { Incident } from "@/lib/workspace"

export type NotificationItem = {
  id: string
  title: string
  message: string
  createdAt: number
  href: string
  read: boolean
}

export type NotificationReport = Incident & {
  updated_at?: number
}

export function reportNotifications(
  session: { userId: string; role: AccessRole },
  reports: NotificationReport[],
  advisoryIds: ReadonlySet<string> = new Set()
): NotificationItem[] {
  return reports.flatMap((report) => {
    const item = (
      kind: string,
      title: string,
      message: string,
      createdAt: number,
      href: string
    ): NotificationItem => ({
      id: `report:${report.id}:${kind}`,
      title,
      message,
      createdAt,
      href,
      read: false,
    })
    if (session.role <= 3) {
      return [
        item(
          "new",
          "New report",
          "A new incident report was submitted.",
          report.created_at,
          session.role <= 2 ? "/manage-reports" : "/report-summaries"
        ),
      ]
    }
    if (session.role === 4) {
      const submitted = advisoryIds.has(report.reporter_id)
      const victim = advisoryIds.has(report.victim_id)
      const suspect = advisoryIds.has(report.suspect_id)
      if (!submitted && !victim && !suspect) return []
      return [
        item(
          "advisory",
          "Advisory class report",
          submitted
            ? "A student in your advisory class submitted a report."
            : "A report involves a student in your advisory class.",
          submitted
            ? report.created_at
            : Math.max(
                report.created_at,
                victim ? (report.victim_linked_at ?? 0) : 0,
                suspect ? (report.suspect_linked_at ?? 0) : 0
              ),
          "/class-reports"
        ),
      ]
    }
    const notifications: NotificationItem[] = []
    // Keep acceptance visible after a report is resolved or dismissed.
    const acceptedAt =
      report.accepted_at ??
      (report.status === "Under Review"
        ? (report.updated_at ?? report.created_at)
        : undefined)
    if (report.reporter_id === session.userId && acceptedAt) {
      notifications.push(
        item(
          "accepted",
          "Report accepted",
          "Your submitted report has been accepted for review.",
          acceptedAt,
          "/my-reports"
        )
      )
    }
    if (
      report.suspect_id === session.userId ||
      report.victim_id === session.userId
    ) {
      notifications.push(
        item(
          "involved",
          "Report involving you",
          "You have been linked to an incident report. Contact the prefect for details.",
          Math.max(
            report.created_at,
            report.suspect_id === session.userId
              ? (report.suspect_linked_at ?? 0)
              : 0,
            report.victim_id === session.userId
              ? (report.victim_linked_at ?? 0)
              : 0
          ),
          "/my-records"
        )
      )
    }
    return notifications
  })
}
