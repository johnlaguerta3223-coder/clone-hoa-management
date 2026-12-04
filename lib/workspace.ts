import {
  canAccess,
  type AccessRole,
  type PagePermission,
  type PermissionMatrix,
} from "@/lib/access-control"

export const MODULES = {
  accounts: {
    title: "Accounts",
    permission: "accounts",
    group: "Workspace",
    description: "View and create user accounts.",
  },
  residence: {
    title: "Residence",
    permission: "residence",
    group: "Workspace",
    description:
      "Manage DHSUD-NCR residence registrations, homeowners, ownership, gate stickers, and standing.",
  },
  "payment-record": {
    title: "Payment Record",
    permission: "paymentRecord",
    group: "Workspace",
    description:
      "Monthly dues remittance form and payment records across all residences.",
  },
  "collector-payments": {
    title: "Collector Payment List",
    permission: "collectorPayments",
    group: "Workspace",
    description:
      "View residences who have not paid yet and record pending payments for admin approval.",
  },
  expenses: {
    title: "Operating Expenses",
    permission: "expenses",
    group: "Workspace",
    description:
      "Log and manage monthly HOA operating expenses for homeowner transparency.",
  },
  announcements: {
    title: "Announcements",
    permission: "announcements",
    group: "Workspace",
    description:
      "Create and publish HOA community announcements for residents and staff.",
  },
  "archive-residence": {
    title: "Archive Residence",
    permission: "archiveResidence",
    group: "Workspace",
    description:
      "View and restore archived residence records (is_deleted = 1).",
  },
  "terms-and-conditions": {
    title: "Manage Terms and Conditions",
    permission: "termsAndConditions",
    group: "Manage System",
    description: "Publish the terms and service agreement.",
  },
  "system-settings": {
    title: "System & Printer Settings",
    permission: "systemSettings",
    group: "Manage System",
    description: "Configure system name, address, and thermal printer for terminals.",
  },
  profile: {
    title: "Profile",
    permission: "profile",
    group: "Account",
    description: "Your account information.",
  },
} as const satisfies Record<
  string,
  {
    title: string
    permission: PagePermission
    group: string
    description: string
  }
>

export type WorkspaceModule = keyof typeof MODULES

export function isWorkspaceModule(value: string): value is WorkspaceModule {
  return Object.hasOwn(MODULES, value)
}

export function navigationFor(role: AccessRole, matrix?: PermissionMatrix) {
  return Object.entries(MODULES)
    .filter(([, item]) => canAccess(role, item.permission, "page", matrix))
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

export type PaymentLogSnapshot = {
  reference_no: string
  description: string
  applicable_period: string
  amount: number
  paid_at: string
  status: "Paid" | "Pending"
  notes: string
}

export type PaymentLogEntry = {
  id: string
  action: "Created" | "Edited" | "Approved"
  actor_name: string
  actor_id: string
  created_at: number
  summary: string
  data: PaymentLogSnapshot
  previous_data?: PaymentLogSnapshot
}

export type ResidencePaymentRecord = {
  id: string
  reference_no: string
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
  status: "Paid" | "Pending"
  paid_at: string
  notes: string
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
  accounts: "Accounts",
  residence: "Residence",
  paymentRecord: "Payment Record",
  collectorPayments: "Collector Payment List",
  expenses: "Operating Expenses",
  announcements: "Announcements",
  archiveResidence: "Archive Residence",
  termsAndConditions: "Manage Terms and Conditions",
  systemSettings: "System & Printer Settings",
  manageAccessRoles: "Access Roles",
  profile: "Profile",
}
