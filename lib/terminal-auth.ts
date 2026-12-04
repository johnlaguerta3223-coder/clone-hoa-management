import "server-only"
import { getCurrentSession, type AppSession } from "@/lib/session"
import { getSessionFromIdToken } from "@/lib/session-token"

export type CollectorAuthResult =
  | { ok: true; session: AppSession; viaBearer: boolean }
  | { ok: false; status: number; error: string }

/**
 * Authenticates a Collector (role === 4) terminal API request.
 * Supports:
 * 1. Native mobile app: `Authorization: Bearer <firebase-id-token>`
 * 2. Web app: `__session` HTTP-only cookie + same-origin check (for mutating requests)
 */
export async function authenticateCollectorRequest(
  request: Request,
  options: { requireSameOriginForCookie?: boolean; forbiddenMessage?: string } = {}
): Promise<CollectorAuthResult> {
  const forbiddenMessage =
    options.forbiddenMessage ??
    "Only collector accounts can use the payment terminal."

  const authHeader = request.headers.get("authorization") ?? ""
  const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i)

  if (bearerMatch) {
    const session = await getSessionFromIdToken(bearerMatch[1].trim())
    if (!session) {
      return { ok: false, status: 401, error: "Invalid or expired session token." }
    }
    if (session.role !== 4) {
      return { ok: false, status: 403, error: forbiddenMessage }
    }
    return { ok: true, session, viaBearer: true }
  }

  const session = await getCurrentSession()
  if (!session || session.role !== 4) {
    return { ok: false, status: 403, error: forbiddenMessage }
  }

  if (
    options.requireSameOriginForCookie !== false &&
    request.headers.get("origin") !== new URL(request.url).origin
  ) {
    return { ok: false, status: 403, error: "Invalid request origin." }
  }

  return { ok: true, session, viaBearer: false }
}
