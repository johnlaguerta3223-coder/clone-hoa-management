import {
  DataTableSkeleton,
  PageHeadingSkeleton,
  StatCardsSkeleton,
} from "@/components/layout/data-table/datatable-skeleton"

export default function DashboardLoading() {
  return (
    <div
      className="flex flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8"
      role="status"
      aria-label="Loading dashboard"
    >
      <PageHeadingSkeleton />
      <StatCardsSkeleton count={5} />
      <DataTableSkeleton columns={8} rows={6} />
    </div>
  )
}
