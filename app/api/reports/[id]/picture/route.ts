import { getCurrentSession } from "@/lib/session"
import { loadWorkspace } from "@/lib/workspace-data"
import { driveRequest } from "@/lib/google-drive"

export const runtime = "nodejs"

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getCurrentSession()
    if (!session) return new Response("Please sign in.", { status: 401 })
    const { id } = await context.params
    const report = (await loadWorkspace(session)).reports.find(
      (item) => item.id === id
    )
    if (!report?.picture)
      return new Response("Picture not found.", { status: 404 })
    const file = await driveRequest(
      `drive/v3/files/${encodeURIComponent(report.picture.id)}?alt=media&supportsAllDrives=true`
    )
    return new Response(file.body, {
      headers: {
        "Content-Type": report.picture.mime_type,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    })
  } catch {
    return new Response("Unable to load the picture. Please try again.", {
      status: 502,
    })
  }
}
