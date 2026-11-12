"use client"
import { type ReactNode } from "react"
import { DataTable } from "@/components/layout/data-table/datatable"
import { getColumns } from "@/app/(workspace)/school-levels/columns"
import { type CatalogItem, type WorkspaceData } from "@/lib/workspace"

export function PageDataTable({
  data,
  onEdit,
  toolbarActions,
}: {
  toolbarActions?: ReactNode
  data: WorkspaceData
  onEdit: (item: CatalogItem) => void
}) {
  return (
    <DataTable
      toolbarActions={toolbarActions}
      columns={getColumns([], onEdit)}
      data={data.catalog.schoolLevels}
      label="entries"
    />
  )
}
