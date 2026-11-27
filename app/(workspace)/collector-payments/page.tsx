import { PageHeading } from "@/components/workspace/page-heading"
import { CollectorPaymentsClient } from "@/app/(workspace)/collector-payments/client"
import { currentBillingMonthLabel } from "@/lib/collector-status"
import { requirePageAccess } from "@/lib/session"
import { loadResidences } from "@/lib/workspace-data"

export default async function CollectorPaymentsPage() {
  const session = await requirePageAccess("collectorPayments")
  const residences = (await loadResidences(session.role)).filter(
    (item) => item.is_deleted === 0
  )

  return (
    <div className="flex w-full max-w-[1200px] flex-1 flex-col gap-6 p-4 sm:p-6">
      <PageHeading module="collector-payments" />

      <CollectorPaymentsClient
        residences={residences}
        currentMonth={currentBillingMonthLabel()}
        currentRole={session.role}
        permissions={session.permissions}
      />
    </div>
  )
}
