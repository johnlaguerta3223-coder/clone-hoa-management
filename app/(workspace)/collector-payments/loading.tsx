import {
  DataTableSkeleton,
  PageHeadingSkeleton,
  StatCardsSkeleton,
} from "@/components/layout/data-table/datatable-skeleton"

export default function CollectorPaymentsLoading() {
  return (
    <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <PageHeadingSkeleton />
      <StatCardsSkeleton count={3} />
      <DataTableSkeleton columns={9} rows={8} showFilterInputs />
    </div>
  )
}
