import { z } from "zod"
import { parseAccessRole } from "@/lib/access-control"
import { canAccessFromDatabase } from "@/lib/access-permissions-data"
import { getAdminAuth, getAdminDatabase } from "@/lib/firebase-admin"
import { getCurrentSession } from "@/lib/session"

export const runtime = "nodejs"

const createSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required.").max(180),
    email: z.string().trim().email("Enter a valid email address."),
    username: z
      .string()
      .trim()
      .min(3, "Username must be at least 3 characters.")
      .max(80)
      .regex(
        /^[A-Za-z0-9._-]+$/,
        "Username can only use letters, numbers, dots, underscores, and hyphens."
      ),
    role: z.coerce.number().int().min(1).max(5),
    assigned_streets: z.array(z.string().trim().min(1).max(120)).optional().default([]),
    residence_id: z.string().trim().max(128).optional().default(""),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(128),
    confirm_password: z.string(),
  })
  .refine((value) => value.password === value.confirm_password, {
    message: "Passwords do not match.",
  })

const updateSchema = z.object({
  id: z.string().trim().min(1),
  name: z.string().trim().min(1, "Name is required.").max(180).optional(),
  email: z.string().trim().email("Enter a valid email address.").optional(),
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters.")
    .max(80)
    .regex(
      /^[A-Za-z0-9._-]+$/,
      "Username can only use letters, numbers, dots, underscores, and hyphens."
    )
    .optional(),
  role: z.coerce.number().int().min(1).max(5).optional(),
  assigned_streets: z.array(z.string().trim().min(1).max(120)).optional(),
  active: z.boolean().optional(),
})

const deleteSchema = z.object({
  id: z.string().trim().min(1),
})

function firebaseAuthErrorMessage(error: unknown, fallback: string) {
  if (typeof error === "object" && error && "code" in error) {
    const code = String((error as { code?: unknown }).code)
    if (code === "auth/email-already-exists") {
      return {
        message: "An account with that email already exists.",
        status: 409,
      }
    }
    if (code === "auth/invalid-email") {
      return { message: "Enter a valid email address.", status: 400 }
    }
    if (code === "auth/invalid-password" || code === "auth/weak-password") {
      return {
        message: "Password must be at least 8 characters.",
        status: 400,
      }
    }
    if (code === "auth/user-not-found") {
      return { message: "Account not found in authentication.", status: 404 }
    }
  }
  return { message: fallback, status: 500 }
}

async function isUsernameTaken(username: string, excludeUserId?: string) {
  const db = getAdminDatabase()
  const [accountsSnap, infoSnap] = await Promise.all([
    db.ref("accounts").get(),
    db.ref("information").get(),
  ])
  const accounts = (accountsSnap.val() ?? {}) as Record<
    string,
    { username?: unknown }
  >
  const info = (infoSnap.val() ?? {}) as Record<string, { username?: unknown }>
  const normalized = username.trim().toLowerCase()

  for (const [id, record] of Object.entries(accounts)) {
    if (excludeUserId && id === excludeUserId) continue
    if (
      typeof record?.username === "string" &&
      record.username.trim().toLowerCase() === normalized
    ) {
      return true
    }
  }

  for (const [id, record] of Object.entries(info)) {
    if (excludeUserId && id === excludeUserId) continue
    if (
      typeof record?.username === "string" &&
      record.username.trim().toLowerCase() === normalized
    ) {
      return true
    }
  }

  return false
}

export async function POST(request: Request) {
  let createdUid: string | null = null
  try {
    const session = await getCurrentSession()
    if (
      !session ||
      !(await canAccessFromDatabase(session.role, "accounts", "add"))
    ) {
      return Response.json(
        { error: "You are not allowed to create accounts." },
        { status: 403 }
      )
    }

    const input = createSchema.parse(await request.json())
    const db = getAdminDatabase()
    const username = input.username.trim().toLowerCase()
    const email = input.email.trim().toLowerCase()

    if (await isUsernameTaken(username)) {
      return Response.json(
        { error: "Username is already in use." },
        { status: 409 }
      )
    }

    if (input.role === 1 && session.role !== 1) {
      return Response.json(
        { error: "Only the HOA Admin (President) can create President accounts." },
        { status: 403 }
      )
    }
    if (input.role === 2 && session.role > 2) {
      return Response.json(
        { error: "Only the President or Secretary can create Secretary accounts." },
        { status: 403 }
      )
    }

    // Strictly enforce 1 Homeowner account per Household
    let linkedResidenceId = ""
    if (input.role === 5 && input.residence_id) {
      const resSnap = await db.ref(`residences/${input.residence_id}`).get()
      const resData = resSnap.val() as {
        account_id?: string
        is_deleted?: unknown
        registration_no?: string
      } | null
      if (!resData || resData.is_deleted === 1 || resData.is_deleted === true) {
        return Response.json(
          { error: "Selected household record was not found." },
          { status: 404 }
        )
      }
      if (resData.account_id) {
        const linkedAccSnap = await db
          .ref(`accounts/${resData.account_id}`)
          .get()
        const linkedAcc = linkedAccSnap.val() as {
          is_deleted?: unknown
        } | null
        if (linkedAcc && linkedAcc.is_deleted !== 1 && linkedAcc.is_deleted !== true) {
          return Response.json(
            {
              error: `Household ${resData.registration_no || input.residence_id} already has an active Homeowner account (strictly 1 account per household).`,
            },
            { status: 409 }
          )
        }
      }
      linkedResidenceId = input.residence_id
    }

    const user = await getAdminAuth().createUser({
      email,
      password: input.password,
      displayName: input.name,
      emailVerified: true,
    })
    createdUid = user.uid

    const now = Date.now()
    await db.ref().update({
      [`accounts/${user.uid}`]: {
        user_id: user.uid,
        email,
        username,
        access_role: input.role,
        assigned_streets:
          input.role === 4 ? input.assigned_streets ?? [] : [],
        active: true,
        is_deleted: 0,
        email_verified: true,
        created_at: now,
        updated_at: now,
        created_by: session.userId,
        added_by: session.name || session.email,
      },
      [`information/${user.uid}`]: {
        user_id: user.uid,
        full_name: input.name,
        username,
        created_at: now,
        updated_at: now,
      },
      ...(linkedResidenceId
        ? {
            [`residences/${linkedResidenceId}/account_id`]: user.uid,
            [`residences/${linkedResidenceId}/email`]: email,
            [`residences/${linkedResidenceId}/updated_at`]: now,
            [`residences/${linkedResidenceId}/updated_by`]: session.userId,
          }
        : {}),
    })

    return Response.json({ success: true, id: user.uid })
  } catch (error) {
    if (createdUid) {
      await getAdminAuth()
        .deleteUser(createdUid)
        .catch(() => {})
    }
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: error.issues[0]?.message || "Check the form fields." },
        { status: 400 }
      )
    }
    console.error("Create account failed", error)
    const mapped = firebaseAuthErrorMessage(error, "Unable to create account.")
    return Response.json({ error: mapped.message }, { status: mapped.status })
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getCurrentSession()
    if (
      !session ||
      !(await canAccessFromDatabase(session.role, "accounts", "edit"))
    ) {
      return Response.json(
        { error: "You are not allowed to update accounts." },
        { status: 403 }
      )
    }

    const input = updateSchema.parse(await request.json())
    if (input.id === session.userId && input.active === false) {
      return Response.json(
        { error: "You cannot deactivate your own account." },
        { status: 400 }
      )
    }
    if (
      input.id === session.userId &&
      input.role !== undefined &&
      input.role !== session.role
    ) {
      return Response.json(
        { error: "You cannot change your own access role." },
        { status: 400 }
      )
    }

    const db = getAdminDatabase()
    const account = (await db.ref(`accounts/${input.id}`).get()).val() as {
      access_role?: unknown
      email?: string
    } | null
    if (!account) {
      return Response.json({ error: "Account not found." }, { status: 404 })
    }

    const targetRole = parseAccessRole(account.access_role)
    if (
      (input.role === 1 || targetRole === 1) &&
      session.role !== 1
    ) {
      return Response.json(
        { error: "Only Root can manage Root accounts." },
        { status: 403 }
      )
    }
    if (
      (input.role === 2 || targetRole === 2) &&
      session.role > 2
    ) {
      return Response.json(
        { error: "Only Root or Super Admin can manage Super Admin accounts." },
        { status: 403 }
      )
    }

    const normalizedUsername = input.username?.trim().toLowerCase()
    const normalizedEmail = input.email?.trim().toLowerCase()

    if (
      normalizedUsername &&
      (await isUsernameTaken(normalizedUsername, input.id))
    ) {
      return Response.json(
        { error: "Username is already in use." },
        { status: 409 }
      )
    }

    if (input.name || normalizedEmail) {
      await getAdminAuth().updateUser(input.id, {
        ...(input.name ? { displayName: input.name } : {}),
        ...(normalizedEmail ? { email: normalizedEmail } : {}),
      })
    }

    const now = Date.now()
    const updates: Record<string, unknown> = {}
    if (input.name) {
      updates[`information/${input.id}/full_name`] = input.name
      updates[`information/${input.id}/updated_at`] = now
    }
    if (normalizedEmail) {
      updates[`accounts/${input.id}/email`] = normalizedEmail
    }
    if (normalizedUsername) {
      updates[`accounts/${input.id}/username`] = normalizedUsername
      updates[`information/${input.id}/username`] = normalizedUsername
      updates[`information/${input.id}/updated_at`] = now
    }
    if (input.role) {
      updates[`accounts/${input.id}/access_role`] = input.role
    }
    if (input.assigned_streets !== undefined) {
      updates[`accounts/${input.id}/assigned_streets`] = input.assigned_streets
    }
    if (input.active !== undefined) {
      updates[`accounts/${input.id}/active`] = input.active
    }
    updates[`accounts/${input.id}/updated_at`] = now

    await db.ref().update(updates)
    return Response.json({ success: true })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: error.issues[0]?.message || "Check the form fields." },
        { status: 400 }
      )
    }
    console.error("Update account failed", error)
    const mapped = firebaseAuthErrorMessage(error, "Unable to update account.")
    return Response.json({ error: mapped.message }, { status: mapped.status })
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getCurrentSession()
    if (
      !session ||
      !(await canAccessFromDatabase(session.role, "accounts", "delete"))
    ) {
      return Response.json(
        { error: "You are not allowed to delete accounts." },
        { status: 403 }
      )
    }

    const { id } = deleteSchema.parse(await request.json())
    if (id === session.userId) {
      return Response.json(
        { error: "You cannot delete your own account." },
        { status: 400 }
      )
    }

    const db = getAdminDatabase()
    const account = (await db.ref(`accounts/${id}`).get()).val() as {
      access_role?: unknown
    } | null
    if (!account) {
      return Response.json({ error: "Account not found." }, { status: 404 })
    }

    const targetRole = parseAccessRole(account.access_role)
    if (targetRole === 1 && session.role !== 1) {
      return Response.json(
        { error: "Only root users can delete root accounts." },
        { status: 403 }
      )
    }

    const now = Date.now()
    await db.ref().update({
      [`accounts/${id}/is_deleted`]: 1,
      [`accounts/${id}/active`]: false,
      [`accounts/${id}/deleted_at`]: now,
      [`accounts/${id}/deleted_by`]: session.name || session.email,
      [`accounts/${id}/updated_at`]: now,
    })

    return Response.json({ success: true })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: error.issues[0]?.message || "Invalid account ID." },
        { status: 400 }
      )
    }
    console.error("Delete account failed", error)
    const mapped = firebaseAuthErrorMessage(error, "Unable to delete account.")
    return Response.json({ error: mapped.message }, { status: mapped.status })
  }
}
