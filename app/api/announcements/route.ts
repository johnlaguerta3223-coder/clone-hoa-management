import { randomUUID } from "node:crypto"
import { z } from "zod"
import { canAccessFromDatabase } from "@/lib/access-permissions-data"
import { getAdminDatabase } from "@/lib/firebase-admin"
import { getCurrentSession } from "@/lib/session"
import { loadAnnouncements } from "@/lib/workspace-data"

export const runtime = "nodejs"

const createSchema = z.object({
  title: z.string().trim().min(1, "Title is required.").max(180),
  content: z.string().trim().min(1, "Announcement content is required.").max(10000),
  category: z.string().trim().max(80).optional().default("General"),
  active: z.boolean().optional().default(true),
})

const updateSchema = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(1, "Title is required.").max(180).optional(),
  content: z
    .string()
    .trim()
    .min(1, "Announcement content is required.")
    .max(10000)
    .optional(),
  category: z.string().trim().max(80).optional(),
  active: z.boolean().optional(),
})

export async function GET() {
  const session = await getCurrentSession()
  if (!session) {
    return Response.json({ error: "Please sign in again." }, { status: 401 })
  }

  const announcements = await loadAnnouncements()
  return Response.json(
    { announcements },
    { headers: { "Cache-Control": "no-store" } }
  )
}

export async function POST(request: Request) {
  try {
    const session = await getCurrentSession()
    if (
      !session ||
      !(await canAccessFromDatabase(session.role, "announcements", "add"))
    ) {
      return Response.json(
        { error: "Only Admin and Root can publish announcements." },
        { status: 403 }
      )
    }

    const input = createSchema.parse(await request.json())
    const id = randomUUID()
    const now = Date.now()
    await getAdminDatabase()
      .ref(`announcements/${id}`)
      .set({
        id,
        title: input.title,
        content: input.content,
        category: input.category || "General",
        active: input.active,
        is_deleted: 0,
        author_name: session.name || session.email,
        created_by: session.userId,
        created_at: now,
        updated_at: now,
      })

    return Response.json({ success: true, id })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: error.issues[0]?.message || "Check the announcement fields." },
        { status: 400 }
      )
    }
    return Response.json(
      { error: "Unable to create announcement." },
      { status: 500 }
    )
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getCurrentSession()
    if (
      !session ||
      !(await canAccessFromDatabase(session.role, "announcements", "edit"))
    ) {
      return Response.json(
        { error: "You do not have permission to update announcements." },
        { status: 403 }
      )
    }

    const input = updateSchema.parse(await request.json())
    const db = getAdminDatabase()
    const current = (await db.ref(`announcements/${input.id}`).get()).val()
    if (!current) {
      return Response.json(
        { error: "Announcement not found." },
        { status: 404 }
      )
    }

    const updates: Record<string, unknown> = {
      updated_at: Date.now(),
    }
    if (input.title !== undefined) updates.title = input.title
    if (input.content !== undefined) updates.content = input.content
    if (input.category !== undefined) updates.category = input.category
    if (input.active !== undefined) updates.active = input.active

    await db.ref(`announcements/${input.id}`).update(updates)
    return Response.json({ success: true })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: error.issues[0]?.message || "Check the announcement fields." },
        { status: 400 }
      )
    }
    return Response.json(
      { error: "Unable to update announcement." },
      { status: 500 }
    )
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getCurrentSession()
    if (
      !session ||
      !(await canAccessFromDatabase(session.role, "announcements", "delete"))
    ) {
      return Response.json(
        { error: "You do not have permission to delete announcements." },
        { status: 403 }
      )
    }

    const { id } = z
      .object({ id: z.string().trim().min(1) })
      .parse(await request.json())

    const db = getAdminDatabase()
    await db.ref(`announcements/${id}`).update({
      is_deleted: 1,
      active: false,
      updated_at: Date.now(),
    })

    return Response.json({ success: true })
  } catch {
    return Response.json(
      { error: "Unable to delete announcement." },
      { status: 500 }
    )
  }
}
