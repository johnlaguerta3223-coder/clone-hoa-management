import { cookies } from "next/headers"

import { parseAccessRole } from "@/lib/access-control"
import { ensureAccessPermissionsSeeded } from "@/lib/access-permissions-data"
import { getAdminAuth, getAdminDatabase } from "@/lib/firebase-admin"
import { SESSION_COOKIE_NAME, SESSION_DURATION_MS } from "@/lib/session"

export const runtime = "nodejs"

function errorResponse(message: string, status: number) {
  return Response.json({ success: false, error: message }, { status })
}

export async function POST(request: Request) {
  let body: { id_token?: unknown }

  try {
    body = (await request.json()) as { id_token?: unknown }
  } catch {
    return errorResponse("Invalid request body.", 400)
  }

  if (typeof body.id_token !== "string" || !body.id_token) {
    return errorResponse("A valid sign-in token is required.", 400)
  }

  try {
    const decodedToken = await getAdminAuth().verifyIdToken(body.id_token, true)

    if (Date.now() / 1000 - decodedToken.auth_time > 5 * 60) {
      return errorResponse("Please sign in again.", 401)
    }

    const accountReference = getAdminDatabase().ref(
      `accounts/${decodedToken.uid}`
    )
    const accountSnapshot = await accountReference.get()
    const account = accountSnapshot.val() as {
      active?: boolean
      email_verified?: boolean
      access_role?: unknown
    } | null
    const role = parseAccessRole(account?.access_role)

    if (!account || account.active !== true) {
      return errorResponse(
        "This account is not active. Please contact support.",
        403
      )
    }

    if (!decodedToken.email_verified || account.email_verified !== true) {
      return errorResponse(
        "Please verify your email address before signing in.",
        403
      )
    }

    if (!role) {
      return errorResponse(
        "This account does not have a valid access role.",
        403
      )
    }

    // Transparently migrate legacy string roles (for example, "student") to 1-5.
    if (account.access_role !== role) {
      await accountReference.update({
        access_role: role,
        updated_at: Date.now(),
      })
    }

    await ensureAccessPermissionsSeeded(decodedToken.uid)

    const sessionCookie = await getAdminAuth().createSessionCookie(
      body.id_token,
      {
        expiresIn: SESSION_DURATION_MS,
      }
    )
    const cookieStore = await cookies()
    cookieStore.set(SESSION_COOKIE_NAME, sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: SESSION_DURATION_MS / 1000,
      path: "/",
      priority: "high",
    })

    return Response.json({ success: true, access_role: role })
  } catch (error) {
    console.error("Unable to create session", error)
    return errorResponse("Unable to start a secure session.", 401)
  }
}

export async function DELETE() {
  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 0,
    path: "/",
  })

  return Response.json({ success: true })
}
