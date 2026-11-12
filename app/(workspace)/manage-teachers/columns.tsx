"use client"
import { type ColumnDef } from "@tanstack/react-table"
import { type Person, type WorkspaceData } from "@/lib/workspace"
import { actions } from "@/components/layout/data-table/actions-column"
import { personColumns } from "@/components/layout/data-table/person-columns"
import { TeacherAdvisory } from "@/components/workspace/related-records"
export function getColumns(
  data: WorkspaceData,
  edit?: (person: Person) => void
): ColumnDef<Person>[] {
  return [
    ...personColumns(data.catalog, "Employee Number"),
    actions(edit, undefined, (teacher) => ({
      label: "View advisory",
      title: teacher.name + " ? Advisory classes",
      content: <TeacherAdvisory teacher={teacher} data={data} />,
    })),
  ]
}
