import { requirePageAccess } from "@/lib/session"
import { loadResidences } from "@/lib/workspace-data"
import { PageHeading } from "@/components/workspace/page-heading"
import { ArchiveResidenceClient } from "./client"

export default async function ArchiveResidencePage() {
  const session = await requirePageAccess("archiveResidence")
  const archivedResidences = (await loadResidences(session.role)).filter(
    (item) => item.is_deleted === 1
  )

  return (
    <div className="flex w-full max-w-[1200px] flex-1 flex-col gap-6 p-4 sm:p-6">
      <PageHeading module="archive-residence" />
      <ArchiveResidenceClient
        residences={archivedResidences}
        currentRole={session.role}
        permissions={session.permissions}
      />
    </div>
  )
}
