import { z } from "zod"
import { getAdminAuth, getAdminDatabase } from "@/lib/firebase-admin"
import { getCurrentSession } from "@/lib/session"

const schema = z.object({
  name: z.string().trim().min(1).max(180),
  email: z.string().trim().email().max(254),
  username: z.string().trim().min(3).max(80).regex(/^[A-Za-z0-9._-]+$/),
})

export async function POST(request: Request) {
  try {
    const session = await getCurrentSession()
    if (!session) return Response.json({ error: "You must be signed in." }, { status: 401 })
    const input = schema.parse(await request.json())
    const db = getAdminDatabase()
    const username = input.username.toLowerCase()
    const match = await db.ref("accounts").orderByChild("username").equalTo(username).limitToFirst(2).get()
    const duplicate = Object.keys(match.val() || {}).some((id) => id !== session.userId)
    if (duplicate) return Response.json({ error: "Username is already in use." }, { status: 409 })
    await getAdminAuth().updateUser(session.userId, { displayName: input.name, email: input.email })
    await db.ref().update({
      [`accounts/${session.userId}/email`]: input.email,
      [`accounts/${session.userId}/username`]: username,
      [`accounts/${session.userId}/updated_at`]: Date.now(),
      [`information/${session.userId}/full_name`]: input.name,
      [`information/${session.userId}/username`]: username,
      [`information/${session.userId}/updated_at`]: Date.now(),
    })
    return Response.json({ success: true })
  } catch (error) {
    if (error instanceof z.ZodError) return Response.json({ error: error.issues[0]?.message || "Check the form fields." }, { status: 400 })
    return Response.json({ error: "Unable to update account information." }, { status: 500 })
  }
}
