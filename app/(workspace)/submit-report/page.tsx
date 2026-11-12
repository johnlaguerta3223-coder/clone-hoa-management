import { requirePageAccess } from "@/lib/session"

import { loadCatalog, loadPeople, loadWorkspace } from "@/lib/workspace-data"
import { MODULES } from "@/lib/workspace"
import { PageHeading } from "@/components/workspace/page-heading"
import { PageClient } from "@/app/(workspace)/submit-report/client"
export default async function Page() {
  const session = await requirePageAccess(MODULES["submit-report"].permission)
  const [catalog, people, workspace] = await Promise.all([
    loadCatalog(),
    loadPeople(),
    loadWorkspace(session),
  ])
  const students = people
    .filter((p) => p.role === 5 && p.active)
    .map(({ id, name, schoolLevel, yearLevel, section }) => ({
      id,
      name,
      schoolLevel,
      yearLevel,
      section,
    }))
  return (
    <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <PageHeading module="submit-report" />
      <PageClient
        reports={workspace.reports.filter(
          (report) => report.status === "Pending"
        )}
        students={students}
        incidentTypes={catalog.incidentTypes ?? []}
        locations={catalog.locations ?? []}
      />
    </div>
  )
}
