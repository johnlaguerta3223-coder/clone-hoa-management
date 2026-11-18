import {
  FormCardSkeleton,
  PageHeadingSkeleton,
} from "@/components/layout/data-table/datatable-skeleton"

export default function TermsAndConditionsLoading() {
  return (
    <div
      className="flex flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8"
      role="status"
      aria-label="Loading terms and conditions"
    >
      <PageHeadingSkeleton />
      <FormCardSkeleton />
    </div>
  )
}
