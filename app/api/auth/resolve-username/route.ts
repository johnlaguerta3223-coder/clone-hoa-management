import { z } from "zod"
import { getAdminDatabase } from "@/lib/firebase-admin"

export const runtime = "nodejs"

export async function POST(request: Request) {
  try {
    const { username } = z
      .object({ username: z.string().trim().min(1).max(80) })
      .parse(await request.json())
    const snapshot = await getAdminDatabase()
      .ref("accounts")
      .orderByChild("username")
      .equalTo(username.toLowerCase())
      .limitToFirst(1)
      .get()
    const account = Object.values(snapshot.val() || {})[0] as
      | { email?: string }
      | undefined
    if (!account?.email) return Response.json({ error: "Account not found." }, { status: 404 })
    return Response.json({ email: account.email })
  } catch {
    return Response.json({ error: "Enter a valid username." }, { status: 400 })
  }
}
