"use client"
import { DataTable } from "@/components/layout/data-table/datatable"
import { getColumns } from "@/app/(workspace)/student-lookup/columns"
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
    />
  )
}
