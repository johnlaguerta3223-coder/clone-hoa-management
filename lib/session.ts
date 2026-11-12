import "server-only"
import { cache } from "react"
import { cookies } from "next/headers"
import { forbidden, unauthorized } from "next/navigation"
import { canAccess, type PagePermission } from "@/lib/access-control"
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

export async function requirePageAccess(permission: PagePermission) {
  const session = await requireSession()

  if (!canAccess(session.role, permission)) forbidden()

  return session
}
