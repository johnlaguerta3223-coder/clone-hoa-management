"use client"
import { DataTable } from "@/components/layout/data-table/datatable"
import { getColumns } from "@/app/(workspace)/advisory-class/columns"
import { type Person, type WorkspaceData } from "@/lib/workspace"
export function PageDataTable({
  data,
  onEdit,
}: {
  data: WorkspaceData
  onEdit?: (item: Person) => void
}) {
  return (
    <DataTable
      columns={getColumns(data.catalog, onEdit)}
      data={data.people}
      label="accounts"
      emptyMessage="No matching accounts. Ask an administrator to assign your advisory sections."
    />
  )
}
