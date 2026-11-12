"use client"
import { type ColumnDef } from "@tanstack/react-table"
import { type Incident } from "@/lib/workspace"
import { actions } from "@/components/layout/data-table/actions-column"
export const reportColumns: ColumnDef<Incident>[] = [
  {
    accessorKey: "occurred_at",
    header: "Date",
  },
  { accessorKey: "type", header: "Type" },
  { accessorKey: "suspect_name", header: "Student named in report" },
  { accessorKey: "status", header: "Status" },
  actions<Incident>(),
]
