"use client"
import { type ColumnDef } from "@tanstack/react-table"
import { type Person, type SchoolCatalog } from "@/lib/workspace"
import { actions } from "@/components/layout/data-table/actions-column"
import { ACCESS_ROLES } from "@/lib/access-control"
import { personColumns } from "@/components/layout/data-table/person-columns"
export function getColumns(
  catalog: SchoolCatalog,
  edit?: (person: Person) => void
): ColumnDef<Person>[] {
  return [...personColumns(catalog, "Employee / Student Number"), actions(edit)]
}

import { Check, Minus } from "lucide-react"
import { PAGE_ACCESS, type AccessRole } from "@/lib/access-control"
import { PERMISSION_LABELS } from "@/lib/workspace"
export type PermissionRow = {
  id: string
  label: string
  allowed: readonly number[]
}
export const permissionRows: PermissionRow[] = Object.entries(PAGE_ACCESS).map(
  ([id, allowed]) => ({
    id,
    label: PERMISSION_LABELS[id as keyof typeof PAGE_ACCESS],
    allowed,
  })
)
export const permissionColumns: ColumnDef<PermissionRow>[] = [
  { accessorKey: "label", header: "Page / capability", enableHiding: false },
  ...(Object.keys(ACCESS_ROLES).map(Number) as AccessRole[]).map(
    (role): ColumnDef<PermissionRow> => ({
      id: `role-${role}`,
      header: `${role} · ${ACCESS_ROLES[role]}`,
      accessorFn: (row) =>
        row.allowed.includes(role) ? "Allowed" : "Not allowed",
      cell: ({ row }) =>
        row.original.allowed.includes(role) ? (
          <Check
            className="mx-auto size-4 text-emerald-600"
            aria-label="Allowed"
          />
        ) : (
          <Minus
            className="mx-auto size-4 text-muted-foreground"
            aria-label="Not allowed"
          />
        ),
    })
  ),
  actions<PermissionRow>(),
]
