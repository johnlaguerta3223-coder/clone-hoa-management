import "server-only"
import { canAccessFromDatabase } from "@/lib/access-permissions-data"
import {
  currentBillingMonthLabel,
  summarizeResidenceDues,
} from "@/lib/collector-status"
import { getAdminDatabase } from "@/lib/firebase-admin"
import type { AppSession } from "@/lib/session"
import type { NotificationItem } from "@/lib/notifications"

export async function loadNotifications(
  session: AppSession
): Promise<NotificationItem[]> {
  const db = getAdminDatabase()
  const readSnapshot = await db.ref(`notification_reads/${session.userId}`).get()
  const items: NotificationItem[] = []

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

  const [
    canViewAccounts,
    canViewTerms,
    canViewAnnouncements,
    canViewPaymentRecord,
    canViewCollectorPayments,
  ] = await Promise.all([
    canAccessFromDatabase(session.role, "accounts", "view"),
    canAccessFromDatabase(session.role, "termsAndConditions", "view"),
    canAccessFromDatabase(session.role, "announcements", "page"),
    canAccessFromDatabase(session.role, "paymentRecord", "page"),
    canAccessFromDatabase(session.role, "collectorPayments", "page"),
  ])

  // 1. Community Announcements (visible to all roles)
  const announcementsSnap = await db.ref("announcements").get()
  const announcements = (announcementsSnap.val() ?? {}) as Record<
    string,
    {
      title?: string
      content?: string
      category?: string
      active?: boolean
      is_deleted?: unknown
      created_at?: number
    }
  >
  for (const [id, raw] of Object.entries(announcements)) {
    if (!raw || typeof raw !== "object") continue
    if (raw.is_deleted === 1 || raw.is_deleted === true) continue
    if (raw.active === false) continue
    const category = raw.category ? `[${raw.category}] ` : ""
    add(
      `announcement:${id}`,
      `${category}${raw.title || "Community Announcement"}`,
      raw.content || "New HOA announcement published.",
      Number(raw.created_at ?? 0),
      canViewAnnouncements ? "/announcements" : "/dashboard"
    )
  }

  // 2. Residence Payment Records (Pending approvals for Root/Admin/Collector, or resident's own payments)
  const residencesSnap = await db.ref("residences").get()
  const residences = (residencesSnap.val() ?? {}) as Record<
    string,
    {
      name?: string
      registration_no?: string
      email?: string
      account_id?: string
      is_deleted?: unknown
      payments?: Record<
        string,
        {
          reference_no?: string
          amount?: number
          applicable_period?: string
          status?: string
          added_by?: string
          created_at?: number
        }
      >
      collector_status_logs?: Record<
        string,
        {
          status?: string
          notes?: string
          month?: string
          updated_at?: number
          updated_by_name?: string
          auto?: boolean
        }
      >
    }
  >
  for (const [resId, res] of Object.entries(residences)) {
    if (!res || typeof res !== "object") continue
    if (res.is_deleted === 1 || res.is_deleted === true) continue

    const isOwnResidence =
      session.role === 5 &&
      (res.account_id === session.userId ||
        (res.email &&
          session.email &&
          res.email.toLowerCase() === session.email.toLowerCase()))

    if (session.role === 5 && !isOwnResidence) continue

    const payments = res.payments ?? {}
    const resLabel = res.name || res.registration_no || resId

    // Automated monthly dues reminder for Residence accounts when unpaid or overdue.
    if (session.role === 5 && isOwnResidence) {
      const currentMonth = currentBillingMonthLabel()
      const dues = summarizeResidenceDues(
        Object.values(payments).filter(
          (p): p is NonNullable<typeof p> => Boolean(p && typeof p === "object")
        ),
        currentMonth
      )
      if (!dues.current_month_paid || dues.overdue_months.length > 0) {
        add(
          `dues-reminder:${resId}:${currentMonth}`,
          `Monthly Dues Reminder — ${currentMonth}`,
          dues.overdue_months.length > 0
            ? `You have ${dues.overdue_months.length} overdue month(s) plus ${currentMonth} due (PHP 150/mo). Keep Good Standing (Q) to stay eligible for Voting, Gate Sticker & Raffle.`
            : `Your ${currentMonth} HOA dues (PHP 150.00) are now open for collection via Field Collector, HOA Office, or Bank Deposit.`,
          Date.now(),
          "/dashboard"
        )
      }
    }

    // Collector visit status / notes are sent to Root, Super Admin, and Admin.
    if (session.role === 1 || session.role === 2 || session.role === 3) {
      for (const [logId, log] of Object.entries(
        res.collector_status_logs ?? {}
      )) {
        if (!log || typeof log !== "object" || log.auto === true) continue
        add(
          `collector-status:${resId}:${logId}`,
          `Collector Update — ${log.status || "Status"}`,
          `${resLabel}: ${log.notes || "No notes"} (by ${log.updated_by_name || "Collector"}${log.month ? `, ${log.month}` : ""}).`,
          Number(log.updated_at ?? 0),
          canViewCollectorPayments ? "/collector-payments" : "/residence"
        )
      }
    }

    for (const [payId, pay] of Object.entries(payments)) {
      if (!pay || typeof pay !== "object") continue
      const status = pay.status === "Pending" ? "Pending" : "Paid"
      const amountStr = `PHP ${Number(pay.amount ?? 0).toLocaleString()}`
      const periodStr = pay.applicable_period
        ? ` (${pay.applicable_period})`
        : ""

      if (session.role === 5) {
        add(
          `payment:${resId}:${payId}`,
          status === "Paid"
            ? `Payment Confirmed — OR #${pay.reference_no || payId}`
            : `Payment Pending Approval — OR #${pay.reference_no || payId}`,
          `${amountStr}${periodStr} recorded for ${resLabel}.`,
          Number(pay.created_at ?? 0),
          "/dashboard"
        )
      } else if (status === "Pending" || canViewPaymentRecord) {
        const targetHref = canViewPaymentRecord
          ? "/payment-record"
          : canViewCollectorPayments
            ? "/collector-payments"
            : "/dashboard"
        add(
          `payment:${resId}:${payId}`,
          status === "Pending"
            ? `Pending Payment Approval — OR #${pay.reference_no || payId}`
            : `Payment Recorded — OR #${pay.reference_no || payId}`,
          `${resLabel}: ${amountStr}${periodStr} by ${pay.added_by || "Staff"}.`,
          Number(pay.created_at ?? 0),
          targetHref
        )
      }
    }
  }

  // 3. New Accounts (for roles with accounts view access)
  if (canViewAccounts) {
    const accounts = (await db.ref("accounts").get()).val() ?? {}
    for (const [id, value] of Object.entries(accounts)) {
      const account = value as {
        email?: string
        is_deleted?: unknown
        created_at?: number
      }
      if (account.is_deleted === 1 || account.is_deleted === true) continue
      add(
        `account:${id}`,
        "New account",
        `${account.email || "An account"} was registered.`,
        account.created_at ?? 0,
        "/accounts"
      )
    }
  }

  // 4. Terms & Conditions versions
  if (canViewTerms) {
    const terms = (await db.ref("terms/versions").get()).val() ?? {}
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
  }

  const reads = readSnapshot.val() ?? {}
  return items
    .filter((item) => Number.isFinite(item.createdAt) && item.createdAt > 0)
    .sort((a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id))
    .slice(0, 100)
    .map((item) => ({ ...item, read: reads[item.id] === true }))
}
