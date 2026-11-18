import "server-only"
import { cache } from "react"
import {
  ACCESS_ROLES,
  PAGE_ACCESS,
  PERMISSION_ACTIONS,
  buildAccessRolesRecords,
  canAccess,
  createDefaultPermissionMatrix,
  normalizePermissionMatrix,
  type AccessRole,
  type AccessRoleSeedRecord,
  type PagePermission,
  type PermissionAction,
  type PermissionMatrix,
} from "@/lib/access-control"
import { getAdminDatabase } from "@/lib/firebase-admin"

export type AccessPermissionsData = {
  matrix: PermissionMatrix
  roles: Record<string, AccessRoleSeedRecord>
}

function needsRootOrSchemaSeed(
  rawPermissions: unknown,
  rawRoles: unknown,
  normalizedMatrix: PermissionMatrix
) {
  if (!rawPermissions || typeof rawPermissions !== "object") return true
  if (!rawRoles || typeof rawRoles !== "object") return true

  const matrix = (rawPermissions as { matrix?: unknown }).matrix
  if (!matrix || typeof matrix !== "object") return true

  const matrixRecord = matrix as Record<string, Record<string, unknown>>
  for (const page of Object.keys(PAGE_ACCESS)) {
    for (const action of PERMISSION_ACTIONS) {
      const key = `${page}:${action}`
      if (!matrixRecord[key] || typeof matrixRecord[key] !== "object") {
        return true
      }
      if (matrixRecord[key]["1"] !== true) {
        return true
      }
      for (const role of Object.keys(ACCESS_ROLES)) {
        if (typeof matrixRecord[key][role] !== "boolean") {
          return true
        }
      }
    }
  }

  const rolesRecord = rawRoles as Record<
    string,
    { all_access?: unknown; permissions?: Record<string, Record<string, unknown>> }
  >
  if (rolesRecord["1"]?.all_access !== true) return true
  for (const page of Object.keys(PAGE_ACCESS)) {
    for (const action of PERMISSION_ACTIONS) {
      if (rolesRecord["1"]?.permissions?.[page]?.[action] !== true) {
        return true
      }
      if (normalizedMatrix[`${page}:${action}`]?.["1"] !== true) {
        return true
      }
    }
  }

  return false
}

export async function ensureAccessPermissionsSeeded(
  updatedBy = "system"
): Promise<AccessPermissionsData> {
  try {
    const db = getAdminDatabase()
    const [permissionsSnap, rolesSnap] = await Promise.all([
      db.ref("access_permissions").get(),
      db.ref("access_roles").get(),
    ])
    const rawPermissions = permissionsSnap.val() as {
      matrix?: unknown
      updated_at?: number
    } | null
    const rawRoles = rolesSnap.val() as Record<string, unknown> | null

    const matrix = normalizePermissionMatrix(rawPermissions?.matrix, rawRoles)
    const now = Date.now()
    const roles = buildAccessRolesRecords(matrix, now)

    if (needsRootOrSchemaSeed(rawPermissions, rawRoles, matrix)) {
      await db.ref().update({
        access_permissions: {
          matrix,
          roles: ACCESS_ROLES,
          seeded: true,
          updated_at: now,
          updated_by: updatedBy,
        },
        access_roles: roles,
      })
    }

    return { matrix, roles }
  } catch {
    const matrix = createDefaultPermissionMatrix()
    return {
      matrix,
      roles: buildAccessRolesRecords(matrix),
    }
  }
}

export const loadAccessPermissions = cache(
  async (options?: {
    seedIfMissing?: boolean
  }): Promise<AccessPermissionsData> => {
    const seedIfMissing = options?.seedIfMissing ?? false
    if (seedIfMissing) {
      return ensureAccessPermissionsSeeded()
    }

    try {
      const db = getAdminDatabase()
      const [permissionsSnap, rolesSnap] = await Promise.all([
        db.ref("access_permissions").get(),
        db.ref("access_roles").get(),
      ])
      const rawPermissions = permissionsSnap.val() as { matrix?: unknown } | null
      const rawRoles = rolesSnap.val() as Record<string, unknown> | null
      const matrix = normalizePermissionMatrix(rawPermissions?.matrix, rawRoles)
      return {
        matrix,
        roles: buildAccessRolesRecords(matrix),
      }
    } catch {
      const matrix = createDefaultPermissionMatrix()
      return {
        matrix,
        roles: buildAccessRolesRecords(matrix),
      }
    }
  }
)

export async function saveAccessPermissions(
  matrixInput: unknown,
  updatedBy: string
): Promise<AccessPermissionsData> {
  const matrix = normalizePermissionMatrix(matrixInput)
  const now = Date.now()
  const roles = buildAccessRolesRecords(matrix, now)
  const db = getAdminDatabase()

  await db.ref().update({
    access_permissions: {
      matrix,
      roles: ACCESS_ROLES,
      seeded: true,
      updated_at: now,
      updated_by: updatedBy,
    },
    access_roles: roles,
  })

  return { matrix, roles }
}

export async function canAccessFromDatabase(
  role: AccessRole,
  permission: PagePermission,
  action: PermissionAction = "view",
  options?: { seedIfMissing?: boolean }
): Promise<boolean> {
  if (role === 1) return true
  const { matrix } = await loadAccessPermissions(options)
  return canAccess(role, permission, action, matrix)
}
