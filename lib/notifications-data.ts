import "server-only"
import { getAdminDatabase } from "@/lib/firebase-admin"
import type { AppSession } from "@/lib/session"
import {
  isAdvisoryStudent,
  loadCatalog,
  loadPeople,
} from "@/lib/workspace-data"
import {
  reportNotifications,
  type NotificationItem,
  type NotificationReport,
} from "@/lib/notifications"

export async function loadNotifications(
  session: AppSession
): Promise<NotificationItem[]> {
  const db = getAdminDatabase()
  const [reportSnapshot, readSnapshot] = await Promise.all([
    db.ref("incident_reports").get(),
    db.ref(`notification_reads/${session.userId}`).get(),
  ])
  const reports = Object.entries(reportSnapshot.val() ?? {}).map(
    ([id, value]) => ({
      ...(value as NotificationReport),
      id,
    })
  )
  const advisoryIds = new Set<string>()
  if (session.role === 4) {
    const [people, catalog] = await Promise.all([loadPeople(), loadCatalog()])
    const teacher = people.find((person) => person.id === session.userId)
    for (const person of people) {
      if (isAdvisoryStudent(person, teacher, catalog))
        advisoryIds.add(person.id)
    }
  }
  const items = reportNotifications(session, reports, advisoryIds)
  if (session.role === 1) {
    const paths = [
      "accounts",
      "school_catalog",
      "terms/versions",
      "student_clearance",
      "parent_messages",
    ] as const
    const snapshots = await Promise.all(paths.map((path) => db.ref(path).get()))
    const [accounts, catalog, terms, clearances, messages] = snapshots.map(
      (snapshot) => snapshot.val() ?? {}
    )
    const add = (
      id: string,
      title: string,
      message: string,
      createdAt: number,
      href: string
    ) => {
      if (Number.isFinite(createdAt) && createdAt > 0)
        items.push({ id, title, message, createdAt, href, read: false })
    }
    for (const [id, value] of Object.entries(accounts)) {
      const account = value as {
        email?: string
        access_role?: number
        created_at?: number
      }
      const href =
        account.access_role === 5
          ? "/manage-students"
          : account.access_role === 4
            ? "/manage-teachers"
            : account.access_role === 3
              ? "/manage-staff"
              : "/manage-admin"
      add(
        `account:${id}`,
        "New account",
        `${account.email || "An account"} was registered.`,
        account.created_at ?? 0,
        href
      )
    }
    for (const resource of ["school-levels", "year-levels", "sections"]) {
      for (const [id, value] of Object.entries(catalog[resource] ?? {})) {
        const record = value as { name: string; created_at?: number }
        add(
          `catalog:${resource}:${id}`,
          "New school data",
          `${record.name} was added to ${resource.replaceAll("-", " ")}.`,
          record.created_at ?? 0,
          `/${resource}`
        )
      }
    }
    for (const [id, value] of Object.entries(terms)) {
      const record = value as { title: string; published_at: number }
      add(
        `terms:${id}`,
        "Terms published",
        record.title,
        record.published_at,
        "/terms-and-conditions"
      )
    }
    for (const [id, value] of Object.entries(clearances)) {
      const record = value as { updated_at: number }
      add(
        `clearance:${id}:${record.updated_at}`,
        "Clearance updated",
        "A student's clearance record was saved.",
        record.updated_at,
        "/manage-clearance"
      )
    }
    for (const [id, value] of Object.entries(messages)) {
      const record = value as { created_at: number }
      add(
        `parent-message:${id}`,
        "Parent message recorded",
        "A parent communication was recorded.",
        record.created_at,
        "/manage-students"
      )
    }
  }
  const reads = readSnapshot.val() ?? {}
  return items
    .filter((item) => Number.isFinite(item.createdAt) && item.createdAt > 0)
    .sort((a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id))
    .slice(0, 100)
    .map((item) => ({ ...item, read: reads[item.id] === true }))
}
