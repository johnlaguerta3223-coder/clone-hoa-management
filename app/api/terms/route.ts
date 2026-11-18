import { randomUUID } from "node:crypto"
import { z } from "zod"
import { canAccessFromDatabase } from "@/lib/access-permissions-data"
import { getCurrentSession } from "@/lib/session"
import { getAdminDatabase } from "@/lib/firebase-admin"
import { loadTerms } from "@/lib/terms-data"

export const runtime = "nodejs"

export async function GET() {
  try {
    return Response.json(
      { terms: await loadTerms() },
      { headers: { "Cache-Control": "no-store" } }
    )
  } catch {
    return Response.json(
      { error: "Unable to load the agreement. Please try again." },
      { status: 500 }
    )
  }
}

export async function PUT(request: Request) {
  const session = await getCurrentSession()
  if (!session)
    return Response.json({ error: "Sign in to continue." }, { status: 401 })
  if (
    !(
      (await canAccessFromDatabase(
        session.role,
        "termsAndConditions",
        "edit"
      )) ||
      (await canAccessFromDatabase(session.role, "termsAndConditions", "add"))
    )
  )
    return Response.json(
      { error: "You do not have permission to manage terms." },
      { status: 403 }
    )
  const parsed = z
    .object({
      title: z.string().trim().min(1).max(150),
      content: z.string().trim().min(1).max(50000),
    })
    .safeParse(await request.json().catch(() => null))
  if (!parsed.success)
    return Response.json(
      { error: "Enter a title and agreement text (up to 50,000 characters)." },
      { status: 400 }
    )
  try {
    const terms = {
      ...parsed.data,
      version: randomUUID(),
      published_at: Date.now(),
    }
    await getAdminDatabase()
      .ref()
      .update({
        "terms/current": terms,
        [`terms/versions/${terms.version}`]: {
          ...terms,
          published_by: session.userId,
        },
      })
    return Response.json({ terms })
  } catch {
    return Response.json(
      { error: "Unable to publish the agreement. Please try again." },
      { status: 500 }
    )
  }
}
