"use client"
import { type ColumnDef } from "@tanstack/react-table"
import { RowActions } from "@/components/layout/data-table/row-actions"
import type { ReactNode } from "react"
export function actions<T>(
  edit?: (item: T) => void,
  details?: (item: T) => ReactNode,
  extraView?: (item: T) => { label: string; title: string; content: ReactNode },
  contactActions = false
): ColumnDef<T> {
  return {
    id: "actions",
    header: "Actions",
    enableHiding: false,
    enableSorting: false,
    enableColumnFilter: false,
    cell: ({ row }) => (
      <RowActions
        row={row}
        contactActions={contactActions}
        onEdit={edit}
        details={details?.(row.original)}
        extraView={extraView?.(row.original)}
      />
    ),
  }
}
