import "server-only"
import {
  ACCESS_ROLES,
  parseAccessRole,
  type AccessRole,
} from "@/lib/access-control"
import { getAdminAuth, getAdminDatabase } from "@/lib/firebase-admin"

export const SESSION_COOKIE_NAME = "__session"
export const SESSION_DURATION_MS = 5 * 24 * 60 * 60 * 1000

export type AppSession = {
  userId: string
  email: string
  name: string
  role: AccessRole
  roleLabel: (typeof ACCESS_ROLES)[AccessRole]
}

export async function getSessionFromToken(
  sessionCookie: string | undefined
): Promise<AppSession | null> {
  if (!sessionCookie) return null

  try {
    const decodedToken = await getAdminAuth().verifySessionCookie(
      sessionCookie,
      true
    )
    const database = getAdminDatabase()
    const [accountSnapshot, informationSnapshot] = await Promise.all([
      database.ref(`accounts/${decodedToken.uid}`).get(),
      database.ref(`information/${decodedToken.uid}`).get(),
    ])
    const account = accountSnapshot.val() as {
      access_role?: unknown
      active?: boolean
      email_verified?: boolean
      email?: string
    } | null
    const information = informationSnapshot.val() as {
      full_name?: string
    } | null
    const role = parseAccessRole(account?.access_role)

    if (
      !account ||
      !role ||
      account.active !== true ||
      account.email_verified !== true
    ) {
      return null
    }

    return {
      userId: decodedToken.uid,
      email: account.email || decodedToken.email || "",
      name:
        information?.full_name ||
        decodedToken.name ||
        decodedToken.email ||
        "User",
      role,
      roleLabel: ACCESS_ROLES[role],
    }
  } catch {
    return null
  }
}
