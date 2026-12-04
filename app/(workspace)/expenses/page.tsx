import { PageHeading } from "@/components/workspace/page-heading"
import { loadHoaExpenses } from "@/lib/expenses-data"
import { requirePageAccess } from "@/lib/session"
import { ExpensesClient } from "./client"

export default async function ExpensesPage() {
  const session = await requirePageAccess("expenses")
  const expenses = await loadHoaExpenses()

  return (
    <div className="flex w-full max-w-[1200px] flex-1 flex-col gap-6 p-4 sm:p-6">
      <PageHeading module="expenses" />
      <ExpensesClient expenses={expenses} permissions={session.permissions} />
    </div>
  )
}
