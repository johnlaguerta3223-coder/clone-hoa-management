import { z } from "zod"
import { getAdminDatabase } from "@/lib/firebase-admin"

export const runtime = "nodejs"

export async function POST(request: Request) {
  try {
    const { username } = z
      .object({ username: z.string().trim().min(1).max(80) })
      .parse(await request.json())
    const normalized = username.toLowerCase()
    const accounts = ((await getAdminDatabase().ref("accounts").get()).val() ??
      {}) as Record<string, { username?: unknown; email?: unknown }>
    const account = Object.values(accounts).find(
      (item) =>
        typeof item?.username === "string" &&
        item.username.trim().toLowerCase() === normalized
    )
    if (!account || typeof account.email !== "string" || !account.email)
      return Response.json({ error: "Account not found." }, { status: 404 })
    return Response.json({ email: account.email })
  } catch {
    return Response.json({ error: "Enter a valid username." }, { status: 400 })
  }
}
