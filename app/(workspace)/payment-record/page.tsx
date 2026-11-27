import { requirePageAccess } from "@/lib/session"
import { loadResidences } from "@/lib/workspace-data"
import { PageHeading } from "@/components/workspace/page-heading"
import { PaymentRecordPageClient } from "./client"

export default async function PaymentRecordPage() {
  const session = await requirePageAccess("paymentRecord")
  const residences = (await loadResidences(session.role)).filter(
    (item) => item.is_deleted === 0
  )

  return (
    <div className="flex w-full max-w-[1200px] flex-1 flex-col gap-6 p-4 sm:p-6">
      <PageHeading module="payment-record" />
      <PaymentRecordPageClient
        residences={residences}
        currentRole={session.role}
        permissions={session.permissions}
      />
    </div>
  )
}
