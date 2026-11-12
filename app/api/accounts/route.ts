import { z } from "zod"
import { getAdminAuth, getAdminDatabase } from "@/lib/firebase-admin"
import { getCurrentSession } from "@/lib/session"
import { parseAccessRole } from "@/lib/access-control"

const schema = z.object({
  name: z.string().trim().min(1).max(180), email: z.string().trim().email(),
  username: z.string().trim().min(3).max(80).regex(/^[A-Za-z0-9._-]+$/),
  role: z.coerce.number().int().min(1).max(4), password: z.string().min(8).max(128),
  confirm_password: z.string(),
}).refine((value) => value.password === value.confirm_password, { message: "Passwords do not match." })

export async function POST(request: Request) {
  try {
    const session = await getCurrentSession(); if (!session || session.role > 2) return Response.json({ error: "You are not allowed to create accounts." }, { status: 403 })
    const input = schema.parse(await request.json()); const db = getAdminDatabase(); const username = input.username.toLowerCase()
    const existing = await db.ref("accounts").orderByChild("username").equalTo(username).limitToFirst(1).get(); if (existing.exists()) return Response.json({ error: "Username is already in use." }, { status: 409 })
    if (input.role === 1 && session.role !== 1) return Response.json({ error: "Only root users can create root accounts." }, { status: 403 })
    const user = await getAdminAuth().createUser({ email: input.email, password: input.password, displayName: input.name, emailVerified: true })
    const now = Date.now(); await db.ref().update({ [`accounts/${user.uid}`]: { user_id: user.uid, email: input.email, username, access_role: input.role, active: true, email_verified: true, created_at: now, updated_at: now, created_by: session.userId }, [`information/${user.uid}`]: { user_id: user.uid, full_name: input.name, username, created_at: now, updated_at: now } })
    return Response.json({ success: true })
  } catch (error) { if (error instanceof z.ZodError) return Response.json({ error: error.issues[0]?.message || "Check the form fields." }, { status: 400 }); return Response.json({ error: "Unable to create account." }, { status: 500 }) }
}

export async function PATCH(request: Request) {
  try {
    const session = await getCurrentSession()
    if (!session || session.role > 2) return Response.json({ error: "You are not allowed to update accounts." }, { status: 403 })
    const input = z.object({ id: z.string().min(1), name: z.string().trim().min(1).max(180).optional(), email: z.string().trim().email().optional(), username: z.string().trim().min(3).max(80).regex(/^[A-Za-z0-9._-]+$/).optional(), role: z.coerce.number().int().min(1).max(4).optional(), active: z.boolean().optional() }).parse(await request.json())
    if (input.id === session.userId && input.active === false) return Response.json({ error: "You cannot deactivate your own account." }, { status: 400 })
    const db = getAdminDatabase(); const account = (await db.ref(`accounts/${input.id}`).get()).val(); if (!account) return Response.json({ error: "Account not found." }, { status: 404 })
    if (input.role === 1 && session.role !== 1) return Response.json({ error: "Only root users can assign root access." }, { status: 403 })
    if (input.username) { const match = await db.ref("accounts").orderByChild("username").equalTo(input.username.toLowerCase()).limitToFirst(2).get(); if (Object.keys(match.val() || {}).some((id) => id !== input.id)) return Response.json({ error: "Username is already in use." }, { status: 409 }) }
    if (input.name || input.email) await getAdminAuth().updateUser(input.id, { ...(input.name ? { displayName: input.name } : {}), ...(input.email ? { email: input.email } : {}) })
    const updates: Record<string, unknown> = {}
    if (input.name) updates[`information/${input.id}/full_name`] = input.name
    if (input.email) updates[`accounts/${input.id}/email`] = input.email
    if (input.username) { updates[`accounts/${input.id}/username`] = input.username.toLowerCase(); updates[`information/${input.id}/username`] = input.username.toLowerCase() }
    if (input.role) updates[`accounts/${input.id}/access_role`] = input.role
    if (input.active !== undefined) updates[`accounts/${input.id}/active`] = input.active
    updates[`accounts/${input.id}/updated_at`] = Date.now(); await db.ref().update(updates)
    return Response.json({ success: true })
  } catch (error) { if (error instanceof z.ZodError) return Response.json({ error: error.issues[0]?.message || "Check the form fields." }, { status: 400 }); return Response.json({ error: "Unable to update account." }, { status: 500 }) }
}
