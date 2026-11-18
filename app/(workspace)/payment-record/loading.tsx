import {
  DataTableSkeleton,
  PageHeadingSkeleton,
  StatCardsSkeleton,
} from "@/components/layout/data-table/datatable-skeleton"
import { Skeleton } from "@/components/ui/skeleton"

export default function PaymentRecordLoading() {
  return (
    <div
      className="flex flex-1 flex-col gap-6 p-4 sm:p-6"
      role="status"
      aria-label="Loading payment records"
    >
      <PageHeadingSkeleton />
      <StatCardsSkeleton count={3} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-9 w-44 rounded-md" />
          <Skeleton className="h-9 w-52 rounded-md" />
          <Skeleton className="h-9 w-56 rounded-md" />
        </div>
        <Skeleton className="h-9 w-36 rounded-md" />
      </div>
      <DataTableSkeleton columns={9} rows={6} />
    </div>
  )
}
