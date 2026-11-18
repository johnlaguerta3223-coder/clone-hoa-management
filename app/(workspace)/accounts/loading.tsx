import {
  DataTableSkeleton,
  PageHeadingSkeleton,
  TabsToolbarSkeleton,
} from "@/components/layout/data-table/datatable-skeleton"

export default function AccountsLoading() {
  return (
    <div
      className="flex flex-1 flex-col gap-6 p-4 sm:p-6"
      role="status"
      aria-label="Loading accounts"
    >
      <PageHeadingSkeleton />
      <TabsToolbarSkeleton tabs={5} actions={1} />
      <DataTableSkeleton columns={7} rows={6} />
    </div>
  )
}
