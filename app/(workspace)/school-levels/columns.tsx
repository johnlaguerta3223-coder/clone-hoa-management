"use client"
import { type ColumnDef } from "@tanstack/react-table"
import { type CatalogItem } from "@/lib/workspace"
import { actions } from "@/components/layout/data-table/actions-column"
export function getColumns(
  parents: CatalogItem[],
  edit: (item: CatalogItem) => void
): ColumnDef<CatalogItem>[] {
  return [
    { accessorKey: "name", header: "Name" },
    {
      id: "parent",
      accessorFn: (item) =>
        parents.find((p) => p.id === item.parent_id)?.name || "—",
      header: "Parent",
    },
    {
      id: "status",
      accessorFn: (item) => (item.active ? "Active" : "Archived"),
      header: "Status",
    },
    actions(edit),
  ]
}
