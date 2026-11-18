import {
  DataTableSkeleton,
  PageHeadingSkeleton,
} from "@/components/layout/data-table/datatable-skeleton"

export default function ArchiveResidenceLoading() {
  return (
    <div
      className="flex flex-1 flex-col gap-6 p-4 sm:p-6"
      role="status"
      aria-label="Loading archived residences"
    >
      <PageHeadingSkeleton />
      <DataTableSkeleton columns={8} rows={6} />
    </div>
  )
}
