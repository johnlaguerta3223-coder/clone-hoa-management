import { requirePageAccess } from "@/lib/session"
import { loadTerms } from "@/lib/terms-data"
import { PageHeading } from "@/components/workspace/page-heading"
import { TermsEditor } from "./client"

export default async function Page() {
  await requirePageAccess("manageSystem")
  return (
    <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <PageHeading module="terms-and-conditions" />
      <TermsEditor initialTerms={await loadTerms()} />
    </div>
  )
}
