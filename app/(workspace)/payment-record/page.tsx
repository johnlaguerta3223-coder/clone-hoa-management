import { Suspense } from "react"
import { getAdminDatabase } from "@/lib/firebase-admin"
import { requirePageAccess } from "@/lib/session"
import { loadResidences } from "@/lib/workspace-data"
import { PageHeading } from "@/components/workspace/page-heading"
import type { HoaPaymentQrConfig } from "@/app/api/payments/qr-config/route"
import { PaymentRecordPageClient } from "./client"

export default async function PaymentRecordPage() {
  const session = await requirePageAccess("paymentRecord")
  const [loadedResidences, qrSnap] = await Promise.all([
    loadResidences(session.role),
    getAdminDatabase().ref("hoa_payment_qr").get(),
  ])
  const allActiveResidences = loadedResidences.filter(
    (item) => item.is_deleted === 0
  )
  const rawQr = qrSnap.val() as HoaPaymentQrConfig | null
  const qrConfig = rawQr && rawQr.qr_image ? rawQr : null

  const residences =
    session.role === 5
      ? allActiveResidences.filter(
          (r) =>
            r.account_id === session.userId ||
            (r.email &&
              session.email &&
              r.email.toLowerCase() === session.email.toLowerCase()) ||
            r.name.toLowerCase() === session.name.toLowerCase()
        )
      : allActiveResidences

  return (
    <div className="flex w-full max-w-[1200px] flex-1 flex-col gap-6 p-4 sm:p-6">
      <PageHeading module="payment-record" />
      <Suspense fallback={null}>
        <PaymentRecordPageClient
          residences={residences}
          currentRole={session.role}
          permissions={session.permissions}
          qrConfig={qrConfig}
        />
      </Suspense>
    </div>
  )
}
