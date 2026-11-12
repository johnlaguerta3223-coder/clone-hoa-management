import { requirePageAccess } from "@/lib/session"
import { loadCatalog } from "@/lib/workspace-data"
import { MODULES, type WorkspaceData } from "@/lib/workspace"
import { PageHeading } from "@/components/workspace/page-heading"
import { PageClient } from "@/app/(workspace)/school-levels/client"
export default async function Page() {
  const session = await requirePageAccess(MODULES["school-levels"].permission)
  const data: WorkspaceData = {
    people: [],
    reports: [],
    records: [],
    catalog: await loadCatalog(),
  }
  return (
    <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <PageHeading module="school-levels" />
      <PageClient data={data} role={session.role} userName={session.name} />
    </div>
  )
}
