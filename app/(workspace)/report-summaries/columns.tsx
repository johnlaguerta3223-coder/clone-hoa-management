"use client"
import { type ColumnDef } from "@tanstack/react-table"
import { type Incident } from "@/lib/workspace"
import { actions } from "@/components/layout/data-table/actions-column"
export function getColumns(
  edit?: (item: Incident) => void
): ColumnDef<Incident>[] {
  return [
    { accessorKey: "occurred_at", header: "Date" },
    { accessorKey: "type", header: "Type" },
    { accessorKey: "suspect_name", header: "Suspect" },
    { accessorKey: "status", header: "Status" },
    actions(edit),
  ]
}
