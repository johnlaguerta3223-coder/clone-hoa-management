import {
  DataTableSkeleton,
  PageHeadingSkeleton,
} from "@/components/layout/data-table/datatable-skeleton"

export default function SystemSettingsLoading() {
  return (
    <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <PageHeadingSkeleton />
      <DataTableSkeleton columns={4} rows={6} />
    </div>
  )
}
