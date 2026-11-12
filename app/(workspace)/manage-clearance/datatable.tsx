"use client"
import { DataTable } from "@/components/layout/data-table/datatable"
import { getColumns } from "@/app/(workspace)/manage-clearance/columns"
import { type StudentRecord, type WorkspaceData } from "@/lib/workspace"

export function PageDataTable({
  data,
  onEdit,
}: {
  data: WorkspaceData
  onEdit?: (item: StudentRecord) => void
}) {
  return (
    <DataTable
      columns={getColumns(onEdit)}
      data={data.records}
      label="records"
    />
  )
}
