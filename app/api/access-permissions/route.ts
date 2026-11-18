import { z } from "zod"
import {
  canAccessFromDatabase,
  ensureAccessPermissionsSeeded,
  saveAccessPermissions,
} from "@/lib/access-permissions-data"
import { getCurrentSession } from "@/lib/session"

const schema = z.object({
  matrix: z.record(z.string(), z.record(z.string(), z.boolean())),
})

export async function GET() {
  const session = await getCurrentSession()
  if (!session) {
    return Response.json({ error: "Please sign in again." }, { status: 401 })
  }

  const data = await ensureAccessPermissionsSeeded(session.userId)
  return Response.json(data, { headers: { "Cache-Control": "no-store" } })
}

export async function POST(request: Request) {
  const session = await getCurrentSession()
  if (!session) {
    return Response.json({ error: "Please sign in again." }, { status: 401 })
  }
  const allowed =
    session.role === 1 ||
    (await canAccessFromDatabase(session.role, "manageAccessRoles", "edit"))
  if (!allowed) {
    return Response.json(
      { error: "Only root users can change permissions." },
      { status: 403 }
    )
  }

  try {
    const { matrix } = schema.parse(await request.json())
    const saved = await saveAccessPermissions(matrix, session.userId)
    return Response.json({ success: true, ...saved })
  } catch {
    return Response.json(
      { error: "Invalid permission settings." },
      { status: 400 }
    )
  }
}
