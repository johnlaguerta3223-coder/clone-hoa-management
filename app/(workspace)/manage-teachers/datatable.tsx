"use client"
import { type ReactNode } from "react"
import { DataTable } from "@/components/layout/data-table/datatable"
import { getColumns } from "@/app/(workspace)/manage-teachers/columns"
import { type Person, type WorkspaceData } from "@/lib/workspace"
export function PageDataTable({
  data,
  onEdit,
  toolbarActions,
}: {
  toolbarActions?: ReactNode
  data: WorkspaceData
  onEdit?: (item: Person) => void
}) {
  return (
    <DataTable
      toolbarActions={toolbarActions}
      columns={getColumns(data, onEdit)}
      data={data.people.filter((person) => person.role === 4)}
      label="accounts"
    />
  )
}
