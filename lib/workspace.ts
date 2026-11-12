import {
  canAccess,
  type AccessRole,
  type PagePermission,
} from "@/lib/access-control"

export const MODULES = {
  accounts: {
    title: "Accounts",
    permission: "manageStudents",
    group: "Workspace",
    description: "View and create user accounts.",
  },
  "offense-policy": {
    title: "Manage Offense Policy",
    permission: "manageSystem",
    group: "Manage System",
    description:
      "Set the recommended actions for first, second, third, and repeated offenses.",
  },
  "incident-types": {
    title: "Manage Incident Type",
    permission: "manageSystem",
    group: "Manage System",
    description: "Add, edit, and archive incident types.",
  },
  locations: {
    title: "Manage Location",
    permission: "manageSystem",
    group: "Manage System",
    description: "Add, edit, and archive report locations.",
  },
  "terms-and-conditions": {
    title: "Manage Terms and Conditions",
    permission: "manageSystem",
    group: "Manage System",
    description:
      "Publish the terms and service agreement for student registration.",
  },
  "manage-reports": {
    title: "Manage Reports",
    permission: "manageReports",
    group: "Workspace",
    description: "Review incidents, record findings, and resolve cases.",
  },
  "manage-students": {
    title: "Manage Students",
    permission: "manageStudents",
    group: "Workspace",
    description: "Manage student accounts and school assignments.",
  },
  "manage-teachers": {
    title: "Manage Teachers",
    permission: "manageTeachers",
    group: "Workspace",
    description: "Manage teacher accounts and advisory sections.",
  },
  "manage-admin": {
    title: "Manage Admin",
    permission: "manageAccessRoles",
    group: "Workspace",
    description: "Create and manage administrator accounts.",
  },
  "manage-staff": {
    title: "Manage Staff",
    permission: "manageStaff",
    group: "Workspace",
    description: "Manage staff accounts and account status.",
  },
  "manage-clearance": {
    title: "Manage Clearance",
    permission: "manageClearance",
    group: "Workspace",
    description:
      "Check clearance and record holds. Open cases automatically prevent clearance.",
  },
  "student-lookup": {
    title: "Student Lookup",
    permission: "studentLookup",
    group: "Workspace",
    description: "Search students by name or school ID.",
  },
  "report-summaries": {
    title: "Reports",
    permission: "reportSummaries",
    group: "Workspace",
    description: "View incident status summaries for clearance checking.",
  },
  "advisory-class": {
    title: "My Advisory Class",
    permission: "advisoryClass",
    group: "Workspace",
    description: "Students in the advisory sections assigned to you.",
  },
  "class-reports": {
    title: "Student Reports",
    permission: "classReports",
    group: "Workspace",
    description:
      "Incident reports involving students in your advisory sections.",
  },
  "student-records": {
    title: "Student Records",
    permission: "studentRecords",
    group: "Workspace",
    description: "Student case counts and clearance status within your access.",
  },
  "submit-report": {
    title: "Submit Report",
    permission: "submitReport",
    group: "Workspace",
    description:
      "Tell the prefect about an incident involving you or another student.",
  },
  "my-reports": {
    title: "My Reports",
    permission: "myReports",
    group: "Workspace",
    description: "Track the reports you submitted.",
  },
  "my-records": {
    title: "My Records",
    permission: "myRecords",
    group: "Workspace",
    description: "Your school information and clearance status.",
  },
  "school-levels": {
    title: "Manage School Level",
    permission: "manageSystem",
    group: "Manage System",
    description: "Create and maintain the school's education levels.",
  },
  "year-levels": {
    title: "Manage Year Level",
    permission: "manageSystem",
    group: "Manage System",
    description: "Organize year levels under their school levels.",
  },
  sections: {
    title: "Manage Section",
    permission: "manageSystem",
    group: "Manage System",
    description: "Organize sections under their year levels.",
  },
  profile: {
    title: "Profile",
    permission: "profile",
    group: "Account",
    description: "Your account and school information.",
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

export function navigationFor(role: AccessRole) {
  // Root has every permission; personal/advisory pages are for the assigned users.
  const operational = [
    "accounts",
    "manage-reports",
    "manage-clearance",
  ]
  return Object.entries(MODULES)
    .filter(([key, item]) => {
      if (!canAccess(role, item.permission)) return false
      if (role <= 2 && item.group === "Workspace")
        return operational.includes(key)
      return true
    })
    .map(([key, item]) => ({ ...item, href: `/${key}` }))
}

export type CatalogItem = {
  created_at?: number
  id: string
  name: string
  parent_id: string
  active: boolean
}
export type SchoolCatalog = {
  incidentTypes?: CatalogItem[]
  locations?: CatalogItem[]
  schoolLevels: CatalogItem[]
  yearLevels: CatalogItem[]
  sections: CatalogItem[]
}
export type Person = {
  profile?: import("@/lib/profile").ProfileInput
  fullAddress?: string
  avatarUrl?: string
  emergencyContact?: import("@/lib/emergency-contact").EmergencyContact
  id: string
  name: string
  email: string
  username?: string
  schoolId: string
  role: AccessRole
  active: boolean
  schoolLevel: string
  yearLevel: string
  section: string
  sectionId: string
  advisorySections: string[]
}
export const REPORT_TYPES = [
  "Verbal",
  "Physical",
  "Cyberbullying",
  "Relational",
  "Other",
] as const
export const REPORT_STATUSES = [
  "Pending",
  "Under Review",
  "Resolved",
  "Dismissed",
] as const
export type Incident = {
  offense_confirmed?: boolean
  offense_number?: number
  disciplinary_action?: string
  accepted_at?: number
  victim_linked_at?: number
  suspect_linked_at?: number
  picture?: { id: string; mime_type: string }
  id: string
  reporter_id: string
  victim_id: string
  victim_name: string
  suspect_id: string
  suspect_name: string
  type: string
  occurred_at: string
  location: string
  description: string
  status: (typeof REPORT_STATUSES)[number]
  resolution: string
  created_at: number
}
export type StudentRecord = {
  id: string
  name: string
  email: string
  avatarUrl?: string
  schoolId: string
  schoolLevel: string
  yearLevel: string
  section: string
  openCases: number
  confirmedOffenses?: number
  clearanceReason?: string
  resolvedCases: number
  clearance: string
  note: string
  manualHold: boolean
}
export type WorkspaceData = {
  people: Person[]
  reports: Incident[]
  records: StudentRecord[]
  catalog: SchoolCatalog
}

export const PERMISSION_LABELS: Record<PagePermission, string> = {
  dashboard: "Dashboard",
  manageStudents: "Manage students",
  manageReports: "Manage reports",
  manageTeachers: "Manage teachers",
  manageStaff: "Manage staff",
  manageClearance: "Manage clearance",
  studentLookup: "Student lookup",
  reportSummaries: "Report summaries",
  advisoryClass: "Advisory class (assigned sections)",
  classReports: "Class reports (assigned sections)",
  studentRecords: "Student records (teachers: assigned sections)",
  submitReport: "Submit a report",
  myReports: "Own submitted reports",
  myRecords: "Own student records",
  profile: "Own profile",
  manageSystem: "Manage school / year levels / sections",
  manageAccessRoles: "Manage access roles",
}
