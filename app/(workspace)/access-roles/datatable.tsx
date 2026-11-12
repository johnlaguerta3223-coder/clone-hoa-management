"use client"
import { DataTable } from "@/components/layout/data-table/datatable"
import { getColumns } from "@/app/(workspace)/access-roles/columns"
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

import {
  permissionColumns,
  permissionRows,
} from "@/app/(workspace)/access-roles/columns"
export function PermissionTable() {
  return (
    <DataTable
      columns={permissionColumns}
      data={permissionRows}
      label="capabilities"
    />
  )
}
