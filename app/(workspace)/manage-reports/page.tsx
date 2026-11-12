import { loadOffensePolicy } from "@/lib/offense-policy-data"
import { requirePageAccess } from "@/lib/session"
import { loadWorkspace } from "@/lib/workspace-data"
import { MODULES } from "@/lib/workspace"
import { PageHeading } from "@/components/workspace/page-heading"
import { PageClient } from "@/app/(workspace)/manage-reports/client"
export default async function Page() {
  const session = await requirePageAccess(MODULES["manage-reports"].permission)
  const [data, policy] = await Promise.all([
    loadWorkspace(session),
    loadOffensePolicy(),
  ])
  return (
    <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <PageHeading module="manage-reports" />
      <PageClient
        policy={policy}
        data={data}
        role={session.role}
        userName={session.name}
      />
    </div>
  )
}
