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

async function loadVerifiedAccountSession(
  uid: string,
  tokenEmail?: string,
  tokenName?: string
): Promise<AppSession | null> {
  const database = getAdminDatabase()
  const [accountSnapshot, informationSnapshot] = await Promise.all([
    database.ref(`accounts/${uid}`).get(),
    database.ref(`information/${uid}`).get(),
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
    userId: uid,
    email: account.email || tokenEmail || "",
    name:
      information?.full_name ||
      tokenName ||
      tokenEmail ||
      "User",
    role,
    roleLabel: ACCESS_ROLES[role],
  }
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
    return await loadVerifiedAccountSession(
      decodedToken.uid,
      decodedToken.email,
      decodedToken.name
    )
  } catch {
    return null
  }
}

export async function getSessionFromIdToken(
  idToken: string | undefined
): Promise<AppSession | null> {
  if (!idToken) return null

  try {
    const decodedToken = await getAdminAuth().verifyIdToken(idToken, true)
    if (!decodedToken.email_verified) return null
    return await loadVerifiedAccountSession(
      decodedToken.uid,
      decodedToken.email,
      decodedToken.name
    )
  } catch {
    return null
  }
}
