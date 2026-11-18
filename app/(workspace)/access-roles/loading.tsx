import { MatrixCardSkeleton } from "@/components/layout/data-table/datatable-skeleton"
import { Skeleton } from "@/components/ui/skeleton"

export default function AccessRolesLoading() {
  return (
    <div
      className="flex flex-1 flex-col gap-6 p-4 sm:p-6"
      role="status"
      aria-label="Loading access roles"
    >
      <div className="grid gap-1.5">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <MatrixCardSkeleton />
    </div>
  )
}
