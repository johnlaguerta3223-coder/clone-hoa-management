"use client"
import { type ColumnDef } from "@tanstack/react-table"
import { type Incident, type Person } from "@/lib/workspace"
import { ParentMessageButtons } from "@/components/workspace/parent-message-buttons"
import { actions } from "@/components/layout/data-table/actions-column"
import { ReportPicture } from "@/components/workspace/report-picture"
export function getColumns(
  edit?: (item: Incident) => void,
  students: Person[] = []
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
    actions(edit, (report) => (
      <div className="grid gap-4">
        <ReportPicture report={report} />
        {students
          .filter(
            (person) =>
              person.role === 5 &&
              [report.victim_id, report.suspect_id].includes(person.id)
          )
          .map((student) => (
            <div key={student.id}>
              <p className="mb-2 text-sm font-medium">
                Contact {student.name}&apos;s mother
              </p>
              <ParentMessageButtons student={student} />
            </div>
          ))}
      </div>
    )),
  ]
}
