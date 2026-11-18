import {
  DataTableSkeleton,
  PageHeadingSkeleton,
} from "@/components/layout/data-table/datatable-skeleton"
import { Skeleton } from "@/components/ui/skeleton"

export default function AnnouncementsLoading() {
  return (
    <div
      className="flex flex-1 flex-col gap-6 p-4 sm:p-6"
      role="status"
      aria-label="Loading announcements"
    >
      <PageHeadingSkeleton />
      <div className="flex justify-end">
        <Skeleton className="h-9 w-44 rounded-md" />
      </div>
      <DataTableSkeleton columns={6} rows={5} />
    </div>
  )
}
