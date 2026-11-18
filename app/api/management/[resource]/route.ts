import { z } from "zod"
import { parseAccessRole, type PagePermission } from "@/lib/access-control"
import { canAccessFromDatabase } from "@/lib/access-permissions-data"
import { getAdminAuth, getAdminDatabase } from "@/lib/firebase-admin"
import { getCurrentSession } from "@/lib/session"
import { recordId } from "@/lib/management-validation"
import { profileUpdateSchema } from "@/lib/profile"

export const runtime = "nodejs"

const permissions: Record<string, PagePermission> = {
  profile: "profile",
  password: "accounts",
}

class RequestError extends Error {
  constructor(
    message: string,
    readonly status = 400
  ) {
    super(message)
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ resource: string }> }
) {
  try {
    const session = await getCurrentSession()
    if (!session)
      return Response.json({ error: "Please sign in again." }, { status: 401 })

    const { resource } = await context.params
    const permission = Object.hasOwn(permissions, resource)
      ? permissions[resource]
      : undefined
    const isPassword = resource === "password"

    if (
      !permission ||
      (!isPassword &&
        !(await canAccessFromDatabase(session.role, permission)))
    )
      return Response.json(
        { error: "You do not have permission for this action." },
        { status: 403 }
      )

    if (request.headers.get("origin") !== new URL(request.url).origin)
      return Response.json(
        { error: "Invalid request origin." },
        { status: 403 }
      )

    if (!request.headers.get("content-type")?.includes("application/json"))
      throw new RequestError("Send a JSON request.")

    let body: unknown
    try {
      body = await request.json()
    } catch {
      throw new RequestError("Invalid request body.")
    }

    if (resource === "password") {
      const input = z
        .object({ id: recordId, password: z.string().min(8).max(128) })
        .strict()
        .parse(body)
      const canChangePassword =
        session.userId === input.id
          ? await canAccessFromDatabase(session.role, "profile", "edit")
          : await canAccessFromDatabase(session.role, "accounts", "edit")
      if (!canChangePassword) {
        throw new RequestError(
          "You do not have permission for this action.",
          403
        )
      }
      const account = (
        await getAdminDatabase().ref(`accounts/${input.id}`).get()
      ).val()
      const targetRole = parseAccessRole(account?.access_role)
      if (!targetRole) throw new RequestError("Account not found.", 404)
      if (session.userId !== input.id && session.role !== 1 && targetRole === 1)
        throw new RequestError(
          "Only root users can change a root account's password.",
          403
        )
      await getAdminAuth().updateUser(input.id, { password: input.password })
      await getAdminAuth().revokeRefreshTokens(input.id)
    } else if (resource === "profile") {
      const input = profileUpdateSchema.parse(body)
      const fullName = [
        input.prefix,
        input.first_name,
        input.middle_name,
        input.last_name,
        input.suffix_name,
      ]
        .filter(Boolean)
        .join(" ")
      const fullAddress = [
        input.street,
        input.barangay,
        input.city,
        input.province,
        input.region,
      ]
        .filter(Boolean)
        .join(", ")
      const updates: Record<string, unknown> = {}
      for (const [key, value] of Object.entries({
        ...input,
        full_name: fullName,
        full_address: fullAddress,
        updated_at: Date.now(),
      }))
        updates[`information/${session.userId}/${key}`] = value
      await getAdminDatabase().ref().update(updates)
    }

    return Response.json({ success: true })
  } catch (error) {
    if (error instanceof z.ZodError)
      return Response.json(
        { error: error.issues[0]?.message || "Check the form fields." },
        { status: 400 }
      )
    if (error instanceof RequestError)
      return Response.json({ error: error.message }, { status: error.status })
    console.error("Management action failed", error)
    return Response.json(
      { error: "Unable to save changes. Please try again." },
      { status: 500 }
    )
  }
}
