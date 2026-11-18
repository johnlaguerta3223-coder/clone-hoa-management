import {
  DataTableSkeleton,
  PageHeadingSkeleton,
} from "@/components/layout/data-table/datatable-skeleton"
import { Skeleton } from "@/components/ui/skeleton"

export default function ResidenceLoading() {
  return (
    <div
      className="flex flex-1 flex-col gap-6 p-4 sm:p-6"
      role="status"
      aria-label="Loading residences"
    >
      <PageHeadingSkeleton />
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Skeleton className="h-9 w-32 rounded-md" />
        <Skeleton className="h-9 w-36 rounded-md" />
      </div>
      <DataTableSkeleton columns={8} rows={6} />
    </div>
  )
}
