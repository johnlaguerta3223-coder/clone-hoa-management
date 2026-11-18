import "server-only"
import { cache } from "react"
import { cookies } from "next/headers"
import { forbidden, unauthorized } from "next/navigation"
import {
  getPagePermissionsForRole,
  type PageActionPermissions,
  type PagePermission,
  type PermissionAction,
} from "@/lib/access-control"
import {
  canAccessFromDatabase,
  loadAccessPermissions,
} from "@/lib/access-permissions-data"
import { getSessionFromToken, SESSION_COOKIE_NAME } from "@/lib/session-token"
export {
  SESSION_COOKIE_NAME,
  SESSION_DURATION_MS,
  type AppSession,
} from "@/lib/session-token"

export const getCurrentSession = cache(async () =>
  getSessionFromToken((await cookies()).get(SESSION_COOKIE_NAME)?.value)
)

export async function requireSession() {
  const session = await getCurrentSession()

  if (!session) unauthorized()

  return session
}

export async function requirePageAccess(
  permission: PagePermission,
  action: PermissionAction = "page"
): Promise<
  import("@/lib/session-token").AppSession & {
    permissions: PageActionPermissions
  }
> {
  const session = await requireSession()
  const { matrix } = await loadAccessPermissions({ seedIfMissing: true })

  if (
    !(await canAccessFromDatabase(session.role, permission, action, {
      seedIfMissing: true,
    }))
  ) {
    forbidden()
  }

  return {
    ...session,
    permissions: getPagePermissionsForRole(session.role, permission, matrix),
  }
}
