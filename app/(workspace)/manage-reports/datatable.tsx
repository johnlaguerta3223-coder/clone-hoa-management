"use client"
import { DataTable } from "@/components/layout/data-table/datatable"
import { getColumns } from "@/app/(workspace)/manage-reports/columns"
import { type Incident, type WorkspaceData } from "@/lib/workspace"

export function PageDataTable({
  data,
  onEdit,
}: {
  data: WorkspaceData
  onEdit?: (item: Incident) => void
}) {
  return (
    <DataTable
      columns={getColumns(onEdit, data.people)}
      data={data.reports}
      label="reports"
    />
  )
}
