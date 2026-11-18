import {
  DataTableSkeleton,
  PageHeadingSkeleton,
  StatCardsSkeleton,
} from "@/components/layout/data-table/datatable-skeleton"

export default function WorkspaceLoading() {
  return (
    <div
      className="flex flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8"
      role="status"
      aria-label="Loading workspace"
    >
      <PageHeadingSkeleton />
      <StatCardsSkeleton count={3} />
      <DataTableSkeleton columns={6} rows={5} />
    </div>
  )
}
