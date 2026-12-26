import { PageHeading } from "@/components/workspace/page-heading"
import { loadHoaExpenses } from "@/lib/expenses-data"
import { requirePageAccess } from "@/lib/session"
import { loadResidences } from "@/lib/workspace-data"
import { ReportsClient } from "./client"

export default async function ReportsPage() {
  const session = await requirePageAccess("reports")
  const [residences, expenses] = await Promise.all([
    loadResidences(session.role),
    loadHoaExpenses(),
  ])

  const activeResidences = residences.filter((r) => r.is_deleted === 0)

  return (
    <div className="flex w-full max-w-[1200px] flex-1 flex-col gap-6 p-4 sm:p-6">
      <PageHeading module="reports" />
      <ReportsClient
        residences={activeResidences}
        expenses={expenses}
        preparedBy={session.name || session.email}
        roleLabel={session.roleLabel}
      />
    </div>
  )
}
