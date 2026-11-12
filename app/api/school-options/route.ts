import { loadCatalog } from "@/lib/workspace-data"

export const runtime = "nodejs"
export async function GET() {
  try {
    const catalog = await loadCatalog()
    const schoolLevels = catalog.schoolLevels.filter((item) => item.active)
    const yearLevels = catalog.yearLevels.filter(
      (item) =>
        item.active &&
        schoolLevels.some((parent) => parent.id === item.parent_id)
    )
    const sections = catalog.sections.filter(
      (item) =>
        item.active && yearLevels.some((parent) => parent.id === item.parent_id)
    )
    return Response.json(
      {
        managed: catalog.schoolLevels.length > 0,
        catalog: { schoolLevels, yearLevels, sections },
      },
      { headers: { "Cache-Control": "no-store" } }
    )
  } catch (error) {
    console.error("Unable to load school options", error)
    return Response.json(
      { error: "Unable to load school choices. Please refresh and try again." },
      { status: 503 }
    )
  }
}
