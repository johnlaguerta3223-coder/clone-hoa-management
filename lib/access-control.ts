export const ACCESS_ROLES = {
  1: "Root / Developer",
  2: "Admin",
  3: "Collector",
  4: "Residence",
  5: "Student",
} as const

export type AccessRole = keyof typeof ACCESS_ROLES

export const PAGE_ACCESS = {
  dashboard: [1, 2, 3, 4, 5],
  manageStudents: [1, 2],
  manageReports: [1, 2],
  manageTeachers: [1, 2],
  manageStaff: [1, 2],
  manageClearance: [1, 2, 3],
  studentLookup: [1, 2, 3],
  reportSummaries: [1, 2, 3],
  advisoryClass: [1, 4],
  classReports: [1, 4],
  studentRecords: [1, 2, 4],
  submitReport: [1, 5],
  myReports: [1, 5],
  myRecords: [1, 5],
  profile: [1, 2, 3, 4, 5],
  manageSystem: [1],
  manageAccessRoles: [1],
} as const satisfies Record<string, readonly AccessRole[]>

export type PagePermission = keyof typeof PAGE_ACCESS

const LEGACY_ROLES: Record<string, AccessRole> = {
  root: 1,
  developer: 1,
  prefect: 2,
  prefec: 2,
  staff: 3,
  teacher: 4,
  student: 5,
}

export function parseAccessRole(value: unknown): AccessRole | null {
  if (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 5
  ) {
    return value as AccessRole
  }

  if (typeof value === "string") {
    const numericRole = Number(value)

    if (Number.isInteger(numericRole) && numericRole >= 1 && numericRole <= 5) {
      return numericRole as AccessRole
    }

    return LEGACY_ROLES[value.trim().toLowerCase()] ?? null
  }

  return null
}

export function canAccess(role: AccessRole, permission: PagePermission) {
  return (PAGE_ACCESS[permission] as readonly AccessRole[]).includes(role)
}
