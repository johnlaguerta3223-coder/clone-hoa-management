import { requirePageAccess } from "@/lib/session"
import { loadOffensePolicy } from "@/lib/offense-policy-data"
import { PageHeading } from "@/components/workspace/page-heading"
import { PolicyEditor } from "./client"
export default async function Page() {
  await requirePageAccess("manageSystem")
  const policy = await loadOffensePolicy()
  return (
    <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <PageHeading module="offense-policy" />
      <PolicyEditor policy={policy} />
    </div>
  )
}
