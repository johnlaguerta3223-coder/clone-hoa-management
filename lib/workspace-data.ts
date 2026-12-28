import "server-only"
import { cache } from "react"
import { parseAccessRole } from "@/lib/access-control"
import {
  parseCollectorStatusLogs,
  parseCollectorStatusRecord,
} from "@/lib/collector-status"
import { getAdminDatabase } from "@/lib/firebase-admin"
import { profileFields, type ProfileInput } from "@/lib/profile"
import type { AppSession } from "@/lib/session"
import type {
  AnnouncementRecord,
  OwnershipType,
  PaymentLogEntry,
  PaymentLogSnapshot,
  PaymentStatus,
  Person,
  ResidenceBillRecord,
  ResidenceLogEntry,
  ResidenceMapInfo,
  ResidencePaymentRecord,
  ResidenceRecord,
  WorkspaceData,
} from "@/lib/workspace"

type Account = {
  access_role?: unknown
  assigned_streets?: unknown
  email?: string
  username?: string
  active?: boolean
  is_deleted?: unknown
  created_by?: string
  added_by?: string
  created_at?: number
}
type Information = {
  full_name?: string
  username?: string
  full_address?: string
  [key: string]: unknown
}

export function normalizeRegistrationKey(registrationNo: string) {
  return registrationNo
    .trim()
    .toUpperCase()
    .replace(/[.#$/[\]\s]+/g, "_")
}

function parseOwnership(raw: Record<string, unknown>): {
  ownership: OwnershipType
  owner: boolean
  non_occupant: boolean
  tenant: boolean
} {
  const value = String(raw.ownership ?? "").trim().toLowerCase()
  if (
    value === "non-occupant" ||
    value === "non_occupant" ||
    raw.non_occupant === true
  ) {
    return {
      ownership: "Non-Occupant",
      owner: false,
      non_occupant: true,
      tenant: false,
    }
  }
  if (value === "tenant" || raw.tenant === true) {
    return {
      ownership: "Tenant",
      owner: false,
      non_occupant: false,
      tenant: true,
    }
  }
  return {
    ownership: "Owner",
    owner: true,
    non_occupant: false,
    tenant: false,
  }
}

function parsePaymentStatus(raw: unknown): PaymentStatus {
  if (raw === "Pending") return "Pending"
  if (raw === "Partially Paid") return "Partially Paid"
  if (raw === "Declined") return "Declined"
  return "Paid"
}

function parsePaymentSnapshot(
  raw: Record<string, unknown>,
  fallbackRef = ""
): PaymentLogSnapshot {
  return {
    reference_no: String(raw.reference_no ?? fallbackRef).trim(),
    description: String(raw.description ?? "Monthly HOA Dues").trim(),
    applicable_period: String(raw.applicable_period ?? "").trim(),
    amount: Number(raw.amount ?? 0) || 0,
    paid_at: String(raw.paid_at ?? "").trim(),
    status: parsePaymentStatus(raw.status),
    notes: String(raw.notes ?? "").trim(),
  }
}

function parsePaymentLogs(
  rawLogs: unknown,
  paymentItem: Record<string, unknown>,
  paymentId: string
): PaymentLogEntry[] {
  const fallbackSnap = parsePaymentSnapshot(paymentItem, paymentId)
  const entries: PaymentLogEntry[] =
    rawLogs && typeof rawLogs === "object"
      ? Object.entries(rawLogs as Record<string, Record<string, unknown>>).flatMap(
          ([id, log]) => {
            if (!log || typeof log !== "object") return []
            const action: PaymentLogEntry["action"] =
              log.action === "Edited"
                ? "Edited"
                : log.action === "Approved"
                  ? "Approved"
                  : log.action === "Declined"
                    ? "Declined"
                    : log.action === "Proof Uploaded"
                      ? "Proof Uploaded"
                      : "Created"
            const data =
              log.data && typeof log.data === "object"
                ? parsePaymentSnapshot(
                    log.data as Record<string, unknown>,
                    fallbackSnap.reference_no
                  )
                : fallbackSnap
            const previous_data =
              log.previous_data && typeof log.previous_data === "object"
                ? parsePaymentSnapshot(
                    log.previous_data as Record<string, unknown>,
                    fallbackSnap.reference_no
                  )
                : undefined
            return [
              {
                id,
                action,
                actor_name: String(log.actor_name ?? "Admin").trim(),
                actor_id: String(log.actor_id ?? "").trim(),
                created_at: Number(log.created_at ?? 0) || 0,
                summary: String(log.summary ?? `${action} payment record`).trim(),
                data,
                previous_data,
              } satisfies PaymentLogEntry,
            ]
          }
        )
      : []

  if (!entries.some((e) => e.action === "Created")) {
    entries.push({
      id: `created_${paymentId}`,
      action: "Created",
      actor_name: String(paymentItem.added_by ?? "Admin").trim(),
      actor_id: "",
      created_at: Number(paymentItem.created_at ?? 0) || 0,
      summary: "Created payment record",
      data: fallbackSnap,
    })
  }

  return entries.sort((a, b) => b.created_at - a.created_at)
}

function parsePayments(rawPayments: unknown): ResidencePaymentRecord[] {
  if (!rawPayments || typeof rawPayments !== "object") return []
  return Object.entries(rawPayments as Record<string, Record<string, unknown>>)
    .flatMap(([id, item]) => {
      if (!item || typeof item !== "object") return []
      return [
        {
          id,
          reference_no: String(item.reference_no ?? "").trim() || id,
          receipt_no:
            typeof item.receipt_no === "string" && item.receipt_no.trim()
              ? item.receipt_no.trim()
              : undefined,
          description: String(item.description ?? "Monthly HOA Dues").trim(),
          applicable_period: String(item.applicable_period ?? "").trim(),
          period_from:
            typeof item.period_from === "string" ? item.period_from : undefined,
          period_to:
            typeof item.period_to === "string" ? item.period_to : undefined,
          months: Array.isArray(item.months)
            ? item.months.filter((m): m is string => typeof m === "string")
            : item.months && typeof item.months === "object"
              ? Object.values(item.months as Record<string, unknown>).filter(
                  (m): m is string => typeof m === "string"
                )
              : undefined,
          source: typeof item.source === "string" ? item.source : undefined,
          payment_channel:
            item.payment_channel === "Collector Terminal (Cash)" ||
            item.payment_channel === "Office Walk-in (Cash)" ||
            item.payment_channel === "Bank Deposit (Verification)" ||
            item.payment_channel === "Online Payment (GCash / QR Ph)"
              ? item.payment_channel
              : item.source === "terminal"
                ? "Collector Terminal (Cash)"
                : "Office Walk-in (Cash)",
          paid_by:
            item.paid_by === "Owner" ||
            item.paid_by === "Tenant" ||
            item.paid_by === "Representative"
              ? item.paid_by
              : "Owner",
          payer_name:
            typeof item.payer_name === "string" && item.payer_name.trim()
              ? item.payer_name.trim()
              : undefined,
          amount: Number(item.amount ?? 0) || 0,
          amount_due:
            typeof item.amount_due === "number" && item.amount_due > 0
              ? item.amount_due
              : undefined,
          status: parsePaymentStatus(item.status),
          paid_at: String(item.paid_at ?? "").trim(),
          notes: String(item.notes ?? "").trim(),
          proof_image:
            typeof item.proof_image === "string" && item.proof_image.trim()
              ? item.proof_image.trim()
              : undefined,
          proof_reference:
            typeof item.proof_reference === "string" &&
            item.proof_reference.trim()
              ? item.proof_reference.trim()
              : undefined,
          declined_reason:
            typeof item.declined_reason === "string" &&
            item.declined_reason.trim()
              ? item.declined_reason.trim()
              : undefined,
          declined_by:
            typeof item.declined_by === "string" && item.declined_by.trim()
              ? item.declined_by.trim()
              : undefined,
          declined_at:
            typeof item.declined_at === "number" ? item.declined_at : undefined,
          added_by: String(item.added_by ?? "Admin").trim(),
          updated_by:
            typeof item.updated_by === "string" && item.updated_by.trim()
              ? item.updated_by.trim()
              : undefined,
          updated_at:
            typeof item.updated_at === "number" ? item.updated_at : undefined,
          approved_by:
            typeof item.approved_by === "string" && item.approved_by.trim()
              ? item.approved_by.trim()
              : undefined,
          approved_at:
            typeof item.approved_at === "number" ? item.approved_at : undefined,
          created_at: Number(item.created_at ?? 0) || 0,
          logs: parsePaymentLogs(item.logs, item, id),
        } satisfies ResidencePaymentRecord,
      ]
    })
    .sort((a, b) => b.created_at - a.created_at)
}

function parseBills(rawBills: unknown): ResidenceBillRecord[] {
  if (!rawBills || typeof rawBills !== "object") return []
  return Object.entries(rawBills as Record<string, Record<string, unknown>>)
    .flatMap(([id, item]) => {
      if (!item || typeof item !== "object") return []
      const month = String(item.month ?? "").trim()
      if (!month) return []
      return [
        {
          id,
          month,
          amount_due: Number(item.amount_due ?? 150) || 150,
          due_date: String(item.due_date ?? "").trim(),
          generated_at: Number(item.generated_at ?? 0) || 0,
          generated_by: String(item.generated_by ?? "System").trim(),
        } satisfies ResidenceBillRecord,
      ]
    })
    .sort((a, b) => b.generated_at - a.generated_at)
}

function parseLogs(rawLogs: unknown): ResidenceLogEntry[] {
  if (!rawLogs || typeof rawLogs !== "object") return []
  return Object.entries(rawLogs as Record<string, Record<string, unknown>>)
    .flatMap(([id, item]) => {
      if (!item || typeof item !== "object") return []
      return [
        {
          id,
          action: String(item.action ?? "Updated").trim(),
          details: String(item.details ?? "").trim(),
          actor_name: String(item.actor_name ?? "System").trim(),
          actor_id: String(item.actor_id ?? "").trim(),
          created_at: Number(item.created_at ?? 0) || 0,
        } satisfies ResidenceLogEntry,
      ]
    })
    .sort((a, b) => b.created_at - a.created_at)
}

function parseMapInfo(rawMap: unknown): ResidenceMapInfo | undefined {
  if (!rawMap || typeof rawMap !== "object") return undefined
  const m = rawMap as Record<string, unknown>
  return {
    block: typeof m.block === "string" ? m.block : "",
    lot: typeof m.lot === "string" ? m.lot : "",
    phase: typeof m.phase === "string" ? m.phase : "",
    latitude: typeof m.latitude === "string" ? m.latitude : "",
    longitude: typeof m.longitude === "string" ? m.longitude : "",
    notes: typeof m.notes === "string" ? m.notes : "",
  }
}

export const loadResidences = cache(
  async (viewerRole?: number): Promise<ResidenceRecord[]> => {
    const db = getAdminDatabase()
    const [snapshot, accountsSnap, infoSnap] = await Promise.all([
      db.ref("residences").get(),
      db.ref("accounts").get(),
      db.ref("information").get(),
    ])
    const records = (snapshot.val() ?? {}) as Record<
      string,
      Record<string, unknown>
    >
    const accounts = (accountsSnap.val() ?? {}) as Record<string, Account>
    const information = (infoSnap.val() ?? {}) as Record<string, Information>
    // Collector visit statuses/notes are internal: Root, Super Admin, Admin, Collector only.
    const isStaffViewer =
      viewerRole === undefined ||
      viewerRole === 1 ||
      viewerRole === 2 ||
      viewerRole === 3 ||
      viewerRole === 4
    const resolveUserLabel = (uid?: unknown, explicit?: unknown) => {
      if (typeof explicit === "string" && explicit.trim()) {
        return explicit.trim()
      }
      if (typeof uid === "string" && uid.trim()) {
        const info = information[uid]
        const acc = accounts[uid]
        if (typeof info?.full_name === "string" && info.full_name.trim()) {
          return info.full_name.trim()
        }
        if (typeof acc?.username === "string" && acc.username.trim()) {
          return acc.username.trim()
        }
        if (typeof acc?.email === "string" && acc.email.trim()) {
          return acc.email.trim()
        }
      }
      return "System"
    }

    return Object.entries(records)
      .flatMap(([id, raw]) => {
        if (!raw || typeof raw !== "object") return []
        const registration_no = String(raw.registration_no ?? id).trim()
        if (!registration_no) return []
        const first_name = String(raw.first_name ?? "").trim()
        const middle_name = String(raw.middle_name ?? "").trim()
        const last_name = String(raw.last_name ?? "").trim()
        const suffix_name = String(raw.suffix_name ?? "").trim()
        const combinedName = [first_name, middle_name, last_name, suffix_name]
          .filter(Boolean)
          .join(" ")
        const name = String(raw.name ?? "").trim() || combinedName || "Unnamed"
        const ownershipInfo = parseOwnership(raw)
        const added_by = resolveUserLabel(
          raw.created_by ?? raw.updated_by,
          raw.added_by
        )
        const parsedLogs =
          viewerRole === undefined || viewerRole <= 3
            ? parseLogs(raw.logs)
            : []

          const mapInfo = parseMapInfo(raw.map_info)
          const street = String(raw.street ?? mapInfo?.phase ?? "").trim()
          const house_number = String(raw.house_number ?? "").trim()
          const blk = String(raw.blk ?? mapInfo?.block ?? "").trim()
          const lot = String(raw.lot ?? mapInfo?.lot ?? "").trim()

          return [
            {
              id,
              registration_no,
              name,
              contact: String(raw.contact ?? "").trim(),
              email: String(raw.email ?? "").trim(),
              subdivision: String(raw.subdivision ?? "").trim() || "Hillcrest",
              barangay:
                String(raw.barangay ?? "").trim() ||
                "Barangay 173 NCR-Caloocan City",
              street,
              house_number,
              blk,
              lot,
              first_name,
            middle_name,
            last_name,
            suffix_name,
            no_of_residents: Math.max(0, Number(raw.no_of_residents ?? 0) || 0),
            ...ownershipInfo,
            property_type: (raw.property_type === "Apartment" ||
            raw.property_type === "Commercial" ||
            raw.property_type === "Church"
              ? raw.property_type
              : "Residential") as
              | "Residential"
              | "Apartment"
              | "Commercial"
              | "Church",
            sticker_number:
              typeof raw.sticker_number === "string"
                ? raw.sticker_number.trim()
                : "",
            sticker_issued_at:
              typeof raw.sticker_issued_at === "string"
                ? raw.sticker_issued_at.trim()
                : "",
            dues_exempt: raw.dues_exempt === true,
            dues_exempt_reason:
              typeof raw.dues_exempt_reason === "string"
                ? raw.dues_exempt_reason.trim()
                : "",
            two_wheels: Math.max(0, Number(raw.two_wheels ?? 0) || 0),
            four_wheels: Math.max(0, Number(raw.four_wheels ?? 0) || 0),
            eight_wheels: Math.max(0, Number(raw.eight_wheels ?? 0) || 0),
            active: raw.active !== false,
            is_deleted: (
              raw.is_deleted === 1 || raw.is_deleted === true ? 1 : 0
            ) as 0 | 1,
            deleted_at:
              typeof raw.deleted_at === "number" ? raw.deleted_at : undefined,
            deleted_by:
              typeof raw.deleted_by === "string" ? raw.deleted_by : undefined,
            added_by,
            account_id:
              typeof raw.account_id === "string" ? raw.account_id : undefined,
            created_at:
              typeof raw.created_at === "number" ? raw.created_at : undefined,
            updated_at:
              typeof raw.updated_at === "number" ? raw.updated_at : undefined,
            payments: parsePayments(raw.payments),
            bills: parseBills(raw.bills),
            map_info: parseMapInfo(raw.map_info),
            logs: parsedLogs,
            ...(isStaffViewer
              ? {
                  collector_status: parseCollectorStatusRecord(
                    raw.collector_status
                  ),
                  collector_status_logs: parseCollectorStatusLogs(
                    raw.collector_status_logs
                  ),
                }
              : {}),
          },
        ]
      })
      .sort((a, b) => a.registration_no.localeCompare(b.registration_no))
  }
)

export const loadPeople = cache(async (): Promise<Person[]> => {
  const db = getAdminDatabase()
  const [a, i] = await Promise.all([
    db.ref("accounts").get(),
    db.ref("information").get(),
  ])
  const accounts = (a.val() ?? {}) as Record<string, Account>
  const information = (i.val() ?? {}) as Record<string, Information>

  const resolveUserLabel = (uid?: string, explicit?: string) => {
    if (explicit && explicit.trim()) return explicit.trim()
    if (uid && uid.trim()) {
      const info = information[uid]
      const acc = accounts[uid]
      if (typeof info?.full_name === "string" && info.full_name.trim()) {
        return info.full_name.trim()
      }
      if (typeof acc?.username === "string" && acc.username.trim()) {
        return acc.username.trim()
      }
      if (typeof acc?.email === "string" && acc.email.trim()) {
        return acc.email.trim()
      }
    }
    return "System"
  }

  return Object.entries(accounts)
    .flatMap(([id, account]) => {
      const role = parseAccessRole(account.access_role)
      if (!role) return []
      const is_deleted: 0 | 1 =
        account.is_deleted === 1 || account.is_deleted === true ? 1 : 0
      if (is_deleted === 1) return []
      const info = information[id] ?? {}
      const addedBy =
        account.created_by === id
          ? "Self-registered"
          : resolveUserLabel(account.created_by, account.added_by)
      return [
        {
          id,
          role,
          assigned_streets: Array.isArray(account.assigned_streets)
            ? account.assigned_streets.filter(
                (s): s is string => typeof s === "string" && s.trim().length > 0
              )
            : [],
          name:
            typeof info.full_name === "string" && info.full_name
              ? info.full_name
              : account.email || "Unnamed account",
          email: account.email || "",
          username:
            account.username ||
            (typeof info.username === "string" ? info.username : ""),
          active: account.active === true,
          is_deleted,
          addedBy,
          createdAt:
            typeof account.created_at === "number"
              ? account.created_at
              : undefined,
          fullAddress:
            typeof info.full_address === "string" ? info.full_address : "",
          profile: Object.fromEntries(
            profileFields.map(({ key }) => [
              key,
              typeof info[key] === "string" ? info[key] : "",
            ])
          ) as ProfileInput,
        },
      ]
    })
    .sort((a, b) => a.name.localeCompare(b.name))
})

export const loadAnnouncements = cache(
  async (): Promise<AnnouncementRecord[]> => {
    const db = getAdminDatabase()
    const snapshot = await db.ref("announcements").get()
    const raw = (snapshot.val() ?? {}) as Record<
      string,
      Record<string, unknown>
    >
    return Object.entries(raw)
      .flatMap(([id, item]) => {
        if (!item || typeof item !== "object") return []
        const is_deleted: 0 | 1 =
          item.is_deleted === 1 || item.is_deleted === true ? 1 : 0
        if (is_deleted === 1) return []
        return [
          {
            id,
            title: String(item.title ?? "").trim() || "Untitled Announcement",
            content: String(item.content ?? "").trim(),
            category: String(item.category ?? "General").trim(),
            active: item.active !== false,
            is_deleted,
            author_name: String(item.author_name ?? "Admin").trim(),
            created_by: String(item.created_by ?? "").trim(),
            created_at: Number(item.created_at ?? 0) || 0,
            updated_at: Number(item.updated_at ?? 0) || 0,
          } satisfies AnnouncementRecord,
        ]
      })
      .sort((a, b) => b.created_at - a.created_at)
  }
)

export const loadWorkspace = cache(
  async (session: AppSession): Promise<WorkspaceData> => {
    const [people, residences, announcements] = await Promise.all([
      loadPeople(),
      loadResidences(session.role),
      loadAnnouncements(),
    ])
    return { people, residences, announcements }
  }
)
