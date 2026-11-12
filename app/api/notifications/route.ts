import { z } from "zod"
import { getCurrentSession } from "@/lib/session"
import { getAdminDatabase } from "@/lib/firebase-admin"
import { loadNotifications } from "@/lib/notifications-data"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const session = await getCurrentSession()
    if (!session)
      return Response.json({ error: "Please sign in again." }, { status: 401 })
    return Response.json(
      { notifications: await loadNotifications(session) },
      {
        headers: { "Cache-Control": "private, no-store" },
      }
    )
  } catch (error) {
    console.error("Unable to load notifications", error)
    return Response.json(
      { error: "Unable to load notifications. Please try again." },
      { status: 500 }
    )
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getCurrentSession()
    if (!session)
      return Response.json({ error: "Please sign in again." }, { status: 401 })
    if (request.headers.get("origin") !== new URL(request.url).origin) {
      return Response.json(
        { error: "Invalid request origin." },
        { status: 403 }
      )
    }
    const parsed = z
      .object({ ids: z.array(z.string().min(1).max(200)).min(1).max(100) })
      .strict()
      .safeParse(await request.json().catch(() => null))
    if (!parsed.success)
      return Response.json(
        { error: "Choose valid notifications." },
        { status: 400 }
      )
    const visible = new Set(
      (await loadNotifications(session)).map((item) => item.id)
    )
    if (parsed.data.ids.some((id) => !visible.has(id))) {
      return Response.json(
        { error: "These notifications are no longer available." },
        { status: 403 }
      )
    }
    await getAdminDatabase()
      .ref(`notification_reads/${session.userId}`)
      .update(Object.fromEntries(parsed.data.ids.map((id) => [id, true])))
    return Response.json({ success: true })
  } catch (error) {
    console.error("Unable to mark notifications read", error)
    return Response.json(
      { error: "Unable to save read status. Please try again." },
      { status: 500 }
    )
  }
}
