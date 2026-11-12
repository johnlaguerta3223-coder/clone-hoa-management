"use client"
import { UserCell } from "@/components/layout/data-table/person-columns"
import { type ColumnDef } from "@tanstack/react-table"
import { type StudentRecord } from "@/lib/workspace"
import { actions } from "@/components/layout/data-table/actions-column"
export function getColumns(
  edit?: (item: StudentRecord) => void
): ColumnDef<StudentRecord>[] {
  return [
    {
      id: "name",
      header: "Name",
      accessorFn: (student) => student.name + " " + student.email,
      cell: ({ row }) => (
        <UserCell
          key={row.original.id + row.original.avatarUrl}
          person={row.original}
        />
      ),
    },
    { accessorKey: "schoolId", header: "Student Number" },
    { accessorKey: "schoolLevel", header: "School Level" },
    { accessorKey: "yearLevel", header: "Year / Grade Level" },
    { accessorKey: "section", header: "Section" },
    {
      accessorKey: "openCases",
      header: "Open cases",
      filterFn: "includesString",
    },
    {
      accessorKey: "resolvedCases",
      header: "Resolved cases",
      filterFn: "includesString",
    },
    { accessorKey: "confirmedOffenses", header: "Confirmed offenses" },
    { accessorKey: "clearance", header: "Clearance" },
    { accessorKey: "clearanceReason", header: "Clearance reason" },
    { accessorKey: "note", header: "Note" },
    actions(edit),
  ]
}
