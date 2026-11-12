import { requirePageAccess } from "@/lib/session"
import { loadWorkspace } from "@/lib/workspace-data"
import { MODULES } from "@/lib/workspace"
import { PageHeading } from "@/components/workspace/page-heading"
import { PageClient } from "@/app/(workspace)/my-records/client"
export default async function Page() {
  const session = await requirePageAccess(MODULES["my-records"].permission)
  const data = await loadWorkspace(session)
  data.records = data.records.filter((record) => record.id === session.userId)
  return (
    <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <PageHeading module="my-records" />
      <PageClient data={data} role={session.role} userName={session.name} />
    </div>
  )
}
