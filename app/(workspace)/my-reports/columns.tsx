"use client"
import { type ColumnDef } from "@tanstack/react-table"
import { type Incident } from "@/lib/workspace"
import { actions } from "@/components/layout/data-table/actions-column"
import { ReportPicture } from "@/components/workspace/report-picture"
export function getColumns(
  edit?: (item: Incident) => void
): ColumnDef<Incident>[] {
  return [
    { accessorKey: "occurred_at", header: "Date" },
    { accessorKey: "type", header: "Type" },
    { accessorKey: "suspect_name", header: "Suspect" },
    { accessorKey: "victim_name", header: "Victim" },
    { accessorKey: "description", header: "Description" },
    {
      id: "picture",
      header: "Picture",
      cell: ({ row }) => <ReportPicture report={row.original} />,
    },
    { accessorKey: "location", header: "Location" },
    { accessorKey: "resolution", header: "Review / outcome" },
    { accessorKey: "status", header: "Status" },
    {
      id: "offense",
      header: "Confirmed offense",
      accessorFn: (r) =>
        r.offense_number ? `#${r.offense_number}` : "Not confirmed",
    },
    { accessorKey: "disciplinary_action", header: "Disciplinary action" },
    actions(edit),
  ]
}
