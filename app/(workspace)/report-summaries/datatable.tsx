"use client"
import { DataTable } from "@/components/layout/data-table/datatable"
import { getColumns } from "@/app/(workspace)/report-summaries/columns"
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
      columns={getColumns(onEdit)}
      data={data.reports}
      label="reports"
    />
  )
}
