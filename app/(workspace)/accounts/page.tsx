import { requirePageAccess } from "@/lib/session"
import { loadWorkspace } from "@/lib/workspace-data"
import { PageHeading } from "@/components/workspace/page-heading"
import { AccountsClient } from "./client"

export default async function AccountsPage() {
  const session = await requirePageAccess("accounts")
  const data = await loadWorkspace(session)
  return (
    <div className="flex w-full max-w-[1200px] flex-1 flex-col gap-6 p-4 sm:p-6">
      <PageHeading module="accounts" />
      <AccountsClient
        people={data.people}
        residences={data.residences.filter((r) => r.is_deleted === 0)}
        currentUserId={session.userId}
        currentRole={session.role}
        permissions={session.permissions}
      />
    </div>
  )
}
