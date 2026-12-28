import {
  canAccess,
  type AccessRole,
  type PagePermission,
  type PermissionMatrix,
} from "@/lib/access-control"

export const MODULES = {
  residence: {
    title: "Households",
    permission: "residence",
    group: "Core Modules",
    description:
      "Standardized household records, strict field validation, AI duplicate detection, ownership type, and audit history.",
    sidebar: true,
  },
  "payment-record": {
    title: "Payments & Dues",
    permission: "paymentRecord",
    group: "Core Modules",
    description:
      "Monthly dues auto-billing, homeowner proof-of-payment verification, approve/decline workflow, and digital E-Receipts.",
    sidebar: true,
  },
  reports: {
    title: "Reports",
    permission: "reports",
    group: "Core Modules",
    description:
      "Consolidated daily and monthly collections, operating expenses summary, paid/unpaid breakdown, and audit trail.",
    sidebar: true,
  },
  expenses: {
    title: "Operating Expenses",
    permission: "expenses",
    group: "Management",
    description:
      "Log and manage monthly HOA operating expenses integrated with financial reports.",
    sidebar: true,
  },
  accounts: {
    title: "User Accounts",
    permission: "accounts",
    group: "Management",
    description:
      "Manage HOA Officer, Collector, and Homeowner (1 account per household) accounts.",
    sidebar: true,
  },
  "collector-payments": {
    title: "Collector Daily List",
    permission: "collectorPayments",
    group: "Core Modules",
    description:
      "Daily collector field payment recording and unpaid household tracking.",
    sidebar: false,
  },
  "archive-residence": {
    title: "Archived Households",
    permission: "archiveResidence",
    group: "Management",
    description:
      "View and restore archived household records (is_deleted = 1).",
    sidebar: false,
  },
  announcements: {
    title: "Announcements",
    permission: "announcements",
    group: "Core Modules",
    description:
      "Centralized HOA notices, monthly dues schedules, and payment-related announcements.",
    sidebar: true,
  },
  "terms-and-conditions": {
    title: "Manage Terms and Conditions",
    permission: "termsAndConditions",
    group: "Manage System",
    description: "Publish the terms and service agreement.",
    sidebar: false,
  },
  "system-settings": {
    title: "System & Printer Settings",
    permission: "systemSettings",
    group: "Manage System",
    description: "Configure HOA profile details and optional thermal printer settings.",
    sidebar: false,
  },
  profile: {
    title: "Profile",
    permission: "profile",
    group: "Account",
    description: "Your account information.",
    sidebar: false,
  },
} as const satisfies Record<
  string,
  {
    title: string
    permission: PagePermission
    group: string
    description: string
    sidebar: boolean
  }
>

export type WorkspaceModule = keyof typeof MODULES

export function isWorkspaceModule(value: string): value is WorkspaceModule {
  return Object.hasOwn(MODULES, value)
}

export function navigationFor(role: AccessRole, matrix?: PermissionMatrix) {
  return Object.entries(MODULES)
    .filter(([key, item]) => {
      // Collectors get direct 1-click access to Collector Daily List in the sidebar
      const showInSidebar =
        item.sidebar || (key === "collector-payments" && role === 4)
      return showInSidebar && canAccess(role, item.permission, "page", matrix)
    })
    .map(([key, item]) => ({ ...item, href: `/${key}` }))
}

export type Person = {
  profile?: import("@/lib/profile").ProfileInput
  fullAddress?: string
  id: string
  name: string
  email: string
  username?: string
  role: AccessRole
  assigned_streets?: string[]
  active: boolean
  is_deleted: 0 | 1
  addedBy?: string
  createdAt?: number
}

export type OwnershipType = "Owner" | "Non-Occupant" | "Tenant"

export const PERMISSION_ACTION_MONTHS = [
  "January 2025",
  "February 2025",
  "March 2025",
  "April 2025",
  "May 2025",
  "June 2025",
  "July 2025",
  "August 2025",
  "September 2025",
  "October 2025",
  "November 2025",
  "December 2025",
  "January 2026",
  "February 2026",
  "March 2026",
  "April 2026",
  "May 2026",
  "June 2026",
  "July 2026",
  "August 2026",
  "September 2026",
  "October 2026",
  "November 2026",
  "December 2026",
] as const

export type PaymentStatus = "Paid" | "Partially Paid" | "Pending" | "Declined"

export type PaymentLogSnapshot = {
  reference_no: string
  description: string
  applicable_period: string
  amount: number
  paid_at: string
  status: PaymentStatus
  notes: string
}

export type PaymentLogEntry = {
  id: string
  action: "Created" | "Edited" | "Approved" | "Declined" | "Proof Uploaded"
  actor_name: string
  actor_id: string
  created_at: number
  summary: string
  data: PaymentLogSnapshot
  previous_data?: PaymentLogSnapshot
}

export type ResidenceBillRecord = {
  id: string
  month: string
  amount_due: number
  due_date: string
  generated_at: number
  generated_by: string
}

export type ResidencePaymentRecord = {
  id: string
  reference_no: string
  receipt_no?: string
  description: string
  applicable_period: string
  period_from?: string
  period_to?: string
  months?: string[]
  source?: string
  payment_channel?: import("@/lib/hoa-masterlist").PaymentChannel
  paid_by?: import("@/lib/hoa-masterlist").PayerType
  payer_name?: string
  amount: number
  amount_due?: number
  status: PaymentStatus
  paid_at: string
  notes: string
  proof_image?: string
  proof_reference?: string
  declined_reason?: string
  declined_by?: string
  declined_at?: number
  added_by: string
  updated_by?: string
  updated_at?: number
  approved_by?: string
  approved_at?: number
  created_at: number
  logs: PaymentLogEntry[]
}

export type ResidenceLogEntry = {
  id: string
  action: string
  details: string
  actor_name: string
  actor_id: string
  created_at: number
}

export type ResidenceMapInfo = {
  block?: string
  lot?: string
  phase?: string
  latitude?: string
  longitude?: string
  notes?: string
}

export type ResidenceRecord = {
  id: string
  registration_no: string
  name: string
  contact: string
  email: string
  subdivision: string
  barangay: string
  street: string
  house_number: string
  blk: string
  lot: string
  first_name: string
  middle_name: string
  last_name: string
  suffix_name: string
  no_of_residents: number
  ownership: OwnershipType
  property_type?: import("@/lib/hoa-masterlist").PropertyType
  sticker_number?: string
  sticker_issued_at?: string
  dues_exempt?: boolean
  dues_exempt_reason?: string
  owner: boolean
  non_occupant: boolean
  tenant: boolean
  two_wheels: number
  four_wheels: number
  eight_wheels: number
  active: boolean
  is_deleted: 0 | 1
  deleted_at?: number
  deleted_by?: string
  added_by: string
  account_id?: string
  created_at?: number
  updated_at?: number
  payments: ResidencePaymentRecord[]
  bills?: ResidenceBillRecord[]
  map_info?: ResidenceMapInfo
  logs: ResidenceLogEntry[]
  /** Latest visit / collection status set by a collector. */
  collector_status?: import("@/lib/collector-status").CollectorStatusRecord | null
  /** History of collector status updates (staff viewers only). */
  collector_status_logs?: import("@/lib/collector-status").CollectorStatusLog[]
}

export type AnnouncementRecord = {
  id: string
  title: string
  content: string
  category: string
  active: boolean
  is_deleted: 0 | 1
  author_name: string
  created_by: string
  created_at: number
  updated_at: number
}

export type WorkspaceData = {
  people: Person[]
  residences: ResidenceRecord[]
  announcements: AnnouncementRecord[]
}

export const PERMISSION_LABELS: Record<PagePermission, string> = {
  dashboard: "Dashboard",
  accounts: "User Accounts",
  residence: "Households",
  paymentRecord: "Payments & Dues",
  collectorPayments: "Collector Daily List",
  reports: "Financial Reports",
  expenses: "Operating Expenses",
  announcements: "Announcements",
  archiveResidence: "Archived Households",
  termsAndConditions: "Manage Terms and Conditions",
  systemSettings: "System & Printer Settings",
  manageAccessRoles: "Access Roles",
  profile: "Profile",
}
