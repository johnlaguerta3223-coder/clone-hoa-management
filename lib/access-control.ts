export const ACCESS_ROLES = {
  1: "Admin (President)",
  2: "Secretary",
  3: "Treasurer",
  4: "Collector",
  5: "Homeowner",
} as const

export type AccessRole = keyof typeof ACCESS_ROLES

export const PERMISSION_ACTIONS = [
  "page",
  "view",
  "add",
  "edit",
  "delete",
] as const

export type PermissionAction = (typeof PERMISSION_ACTIONS)[number]

export const PERMISSION_ACTION_LABELS: Record<PermissionAction, string> = {
  page: "View Page",
  view: "View",
  add: "Add / Create",
  edit: "Edit",
  delete: "Delete",
}

export type PermissionMatrix = Record<string, Record<string, boolean>>

export const PAGE_ACCESS = {
  dashboard: [1, 2, 3, 4, 5],
  accounts: [1, 2],
  residence: [1, 2, 3, 4],
  paymentRecord: [1, 2, 3, 4, 5],
  collectorPayments: [1, 2, 3, 4],
  reports: [1, 2, 3, 4],
  expenses: [1, 3],
  announcements: [1, 2, 3, 4, 5],
  archiveResidence: [1, 2],
  termsAndConditions: [1],
  systemSettings: [1],
  manageAccessRoles: [1],
  profile: [1, 2, 3, 4, 5],
} as const satisfies Record<string, readonly AccessRole[]>

export type PagePermission = keyof typeof PAGE_ACCESS

export type PageActionPermissions = {
  canAccessPage: boolean
  canView: boolean
  canAdd: boolean
  canEdit: boolean
  canDelete: boolean
}

export type RolePermissionMap = Record<
  PagePermission,
  Record<PermissionAction, boolean>
>

export type AccessRoleSeedRecord = {
  id: AccessRole
  name: (typeof ACCESS_ROLES)[AccessRole]
  all_access: boolean
  permissions: RolePermissionMap
  updated_at: number
}

const ALL_ROLE_IDS = Object.keys(ACCESS_ROLES).map(Number) as AccessRole[]

const LEGACY_PAGE_ALIASES: Partial<Record<PagePermission, string>> = {
  accounts: "manageStudents",
  termsAndConditions: "manageSystem",
}

function defaultActionPermission(
  page: PagePermission,
  action: PermissionAction,
  role: AccessRole
): boolean {
  if (role === 1) return true
  const inPageAccess = (PAGE_ACCESS[page] as readonly number[]).includes(role)
  if (!inPageAccess) return false

  if (action === "page" || action === "view") {
    return true
  }

  if (role === 2) {
    // Secretary: Primary owner of Households, Archive, Announcements & Homeowner Account provisioning; read-only on Payments/Reports
    if (page === "residence" || page === "announcements") {
      return action === "add" || action === "edit" || action === "delete"
    }
    if (page === "accounts") {
      return action === "add" || action === "edit"
    }
    if (page === "archiveResidence" || page === "profile") {
      return action === "edit"
    }
    return false
  }

  if (role === 3) {
    // Treasurer: Primary owner of Payments, Verification, Operating Expenses, Reports & Payment Notices; read-only on Households
    if (page === "expenses") {
      return action === "add" || action === "edit" || action === "delete"
    }
    if (
      page === "paymentRecord" ||
      page === "collectorPayments" ||
      page === "announcements"
    ) {
      return action === "add" || action === "edit"
    }
    if (page === "profile") {
      return action === "edit"
    }
    return false
  }

  if (role === 4) {
    // Collector default: can add (payments) on residence / paymentRecord / collectorPayments and edit own profile
    if (
      page === "residence" ||
      page === "paymentRecord" ||
      page === "collectorPayments"
    )
      return action === "add"
    if (page === "profile") return action === "edit"
    return false
  }

  if (role === 5) {
    // Homeowner default: can edit own profile and submit payment proofs on paymentRecord
    if (page === "profile") return action === "edit"
    if (page === "paymentRecord") return action === "add"
    return false
  }

  return false
}

export function createDefaultPermissionMatrix(): PermissionMatrix {
  return Object.fromEntries(
    (Object.keys(PAGE_ACCESS) as PagePermission[]).flatMap((page) =>
      PERMISSION_ACTIONS.map((action) => [
        `${page}:${action}`,
        Object.fromEntries(
          ALL_ROLE_IDS.map((role) => [
            String(role),
            defaultActionPermission(page, action, role),
          ])
        ),
      ])
    )
  )
}

export function normalizePermissionMatrix(
  matrixInput?: unknown,
  rolesInput?: unknown
): PermissionMatrix {
  const base = createDefaultPermissionMatrix()
  const rawMatrix =
    matrixInput && typeof matrixInput === "object"
      ? (matrixInput as Record<string, unknown>)
      : {}
  const rawRoles =
    rolesInput && typeof rolesInput === "object"
      ? (rolesInput as Record<string, unknown>)
      : {}

  for (const page of Object.keys(PAGE_ACCESS) as PagePermission[]) {
    const legacyPage = LEGACY_PAGE_ALIASES[page]

    for (const action of PERMISSION_ACTIONS) {
      const key = `${page}:${action}`
      const legacyKey = legacyPage ? `${legacyPage}:${action}` : undefined
      const fallbackViewKey = action === "page" ? `${page}:view` : undefined
      const entry =
        rawMatrix[key] && typeof rawMatrix[key] === "object"
          ? (rawMatrix[key] as Record<string, unknown>)
          : legacyKey &&
              rawMatrix[legacyKey] &&
              typeof rawMatrix[legacyKey] === "object"
            ? (rawMatrix[legacyKey] as Record<string, unknown>)
            : fallbackViewKey &&
                rawMatrix[fallbackViewKey] &&
                typeof rawMatrix[fallbackViewKey] === "object"
              ? (rawMatrix[fallbackViewKey] as Record<string, unknown>)
              : undefined

      for (const role of ALL_ROLE_IDS) {
        if (role === 1) {
          base[key][String(role)] = true
          continue
        }

        // Enforce strict Separation of Duties ceiling for Secretary (2), Treasurer (3), Collector (4), Homeowner (5)
        const roleAllowedOnPage = (
          PAGE_ACCESS[page] as readonly number[]
        ).includes(role)
        if (!roleAllowedOnPage) {
          base[key][String(role)] = false
          continue
        }

        // Keep Secretary read-only on payment mutations and Treasurer read-only on household mutations
        if (
          (role === 2 &&
            (page === "paymentRecord" || page === "collectorPayments") &&
            action !== "page" &&
            action !== "view") ||
          (role === 3 &&
            page === "residence" &&
            action !== "page" &&
            action !== "view")
        ) {
          base[key][String(role)] = false
          continue
        }

        const roleKey = String(role)
        const roleNode =
          rawRoles[roleKey] && typeof rawRoles[roleKey] === "object"
            ? (rawRoles[roleKey] as {
                all_access?: unknown
                permissions?: Record<string, Record<string, unknown>>
              })
            : undefined

        if (typeof entry?.[roleKey] === "boolean") {
          base[key][roleKey] = entry[roleKey] as boolean
        } else if (roleNode?.all_access === true) {
          base[key][roleKey] = true
        } else if (
          typeof roleNode?.permissions?.[page]?.[action] === "boolean"
        ) {
          base[key][roleKey] = roleNode.permissions[page][action] as boolean
        } else if (
          action === "page" &&
          typeof roleNode?.permissions?.[page]?.view === "boolean"
        ) {
          base[key][roleKey] = roleNode.permissions[page].view as boolean
        } else if (
          legacyPage &&
          typeof roleNode?.permissions?.[legacyPage]?.[action] === "boolean"
        ) {
          base[key][roleKey] = roleNode.permissions[legacyPage][
            action
          ] as boolean
        }
      }
    }
  }

  return base
}

export function buildAccessRolesRecords(
  matrix: PermissionMatrix,
  updatedAt = Date.now()
): Record<string, AccessRoleSeedRecord> {
  const normalized = normalizePermissionMatrix(matrix)

  return Object.fromEntries(
    ALL_ROLE_IDS.map((role) => {
      const roleKey = String(role)
      const isRoot = role === 1
      const permissions = Object.fromEntries(
        (Object.keys(PAGE_ACCESS) as PagePermission[]).map((page) => [
          page,
          Object.fromEntries(
            PERMISSION_ACTIONS.map((action) => [
              action,
              isRoot
                ? true
                : Boolean(normalized[`${page}:${action}`]?.[roleKey]),
            ])
          ) as Record<PermissionAction, boolean>,
        ])
      ) as RolePermissionMap

      return [
        roleKey,
        {
          id: role,
          name: ACCESS_ROLES[role],
          all_access: isRoot,
          permissions,
          updated_at: updatedAt,
        },
      ]
    })
  )
}

const LEGACY_ROLES: Record<string, AccessRole> = {
  root: 1,
  developer: 1,
  president: 1,
  "admin (president)": 1,
  "super admin": 2,
  super_admin: 2,
  superadmin: 2,
  secretary: 2,
  prefect: 3,
  prefec: 3,
  admin: 3,
  treasurer: 3,
  staff: 4,
  collector: 4,
  teacher: 5,
  residence: 5,
  homeowner: 5,
  household: 5,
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

export function canAccess(
  role: AccessRole,
  permission: PagePermission,
  action: PermissionAction = "page",
  matrix?: PermissionMatrix
) {
  if (role === 1) return true

  if (!(PAGE_ACCESS[permission] as readonly number[]).includes(role)) {
    return false
  }

  if (
    (role === 2 &&
      (permission === "paymentRecord" || permission === "collectorPayments") &&
      action !== "page" &&
      action !== "view") ||
    (role === 3 &&
      permission === "residence" &&
      action !== "page" &&
      action !== "view")
  ) {
    return false
  }

  const configured = matrix?.[`${permission}:${action}`]?.[String(role)]
  if (typeof configured === "boolean") {
    return configured
  }

  if (action === "page") {
    const fallbackView = matrix?.[`${permission}:view`]?.[String(role)]
    if (typeof fallbackView === "boolean") {
      return fallbackView
    }
  }

  return defaultActionPermission(permission, action, role)
}

export function getPagePermissionsForRole(
  role: AccessRole,
  permission: PagePermission,
  matrix?: PermissionMatrix
): PageActionPermissions {
  return {
    canAccessPage: canAccess(role, permission, "page", matrix),
    canView: canAccess(role, permission, "view", matrix),
    canAdd: canAccess(role, permission, "add", matrix),
    canEdit: canAccess(role, permission, "edit", matrix),
    canDelete: canAccess(role, permission, "delete", matrix),
  }
}
