import { requirePageAccess } from "@/lib/session"
import { loadWorkspace } from "@/lib/workspace-data"
import { PageHeading } from "@/components/workspace/page-heading"
import { AccountsClient } from "./client"

export default async function AccountsPage() {
  const session = await requirePageAccess("manageStudents")
  const data = await loadWorkspace(session)
  return (
    <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6">
      <PageHeading module="accounts" />
      <AccountsClient people={data.people} />
    </div>
  )
}
