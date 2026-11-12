"use client"
import { type ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/layout/data-table/datatable"
import { personColumns } from "@/components/layout/data-table/person-columns"
import { actions } from "@/components/layout/data-table/actions-column"
import { getColumns as reportColumns } from "@/app/(workspace)/manage-reports/columns"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  type CatalogItem,
  type Incident,
  type Person,
  type WorkspaceData,
} from "@/lib/workspace"
import { advisoryData, isAdvisoryStudent, studentReports } from "@/lib/advisory"

function ReportsTable({
  reports,
  data,
}: {
  reports: Incident[]
  data: WorkspaceData
}) {
  const columns: ColumnDef<Incident>[] = [
    {
      id: "reporter",
      header: "Reported by",
      accessorFn: (report) =>
        data.people.find((person) => person.id === report.reporter_id)?.name ||
        "Unknown account",
    },
    ...reportColumns(undefined, data.people).map((column) =>
      "accessorKey" in column && column.accessorKey === "status"
        ? {
            ...column,
            cell: ({ row }: { row: { original: Incident } }) => (
              <Badge
                variant={
                  row.original.status === "Resolved" ? "default" : "secondary"
                }
              >
                {row.original.status}
              </Badge>
            ),
          }
        : column
    ),
  ]
  return (
    <DataTable
      columns={columns}
      data={reports}
      label="reports"
      emptyMessage="No reports found."
    />
  )
}
export function StudentReports({
  student,
  data,
}: {
  student: Person
  data: WorkspaceData
}) {
  const { submitted, involved } = studentReports(student.id, data)
  return (
    <div className="my-6 grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>
            Reports made by {student.name} ({submitted.length})
          </CardTitle>
          <CardDescription>
            All reports submitted by this student.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ReportsTable reports={submitted} data={data} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>
            Reports involving {student.name} ({involved.length})
          </CardTitle>
          <CardDescription>
            Reports linked to this student as a victim or suspect.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ReportsTable reports={involved} data={data} />
        </CardContent>
      </Card>
    </div>
  )
}
export function TeacherAdvisory({
  teacher,
  data,
}: {
  teacher: Person
  data: WorkspaceData
}) {
  const { students, sections, reports } = advisoryData(teacher, data)
  const columns: ColumnDef<CatalogItem>[] = [
    {
      id: "school",
      header: "School Level",
      accessorFn: (section) => {
        const year = data.catalog.yearLevels.find(
          (year) => year.id === section.parent_id
        )
        return (
          data.catalog.schoolLevels.find(
            (school) => school.id === year?.parent_id
          )?.name || "Not provided"
        )
      },
    },
    {
      id: "year",
      header: "Year / Grade Level",
      accessorFn: (section) =>
        data.catalog.yearLevels.find((year) => year.id === section.parent_id)
          ?.name || "Not provided",
    },
    { accessorKey: "name", header: "Section" },
    {
      id: "students",
      header: "Students",
      accessorFn: (section) =>
        students.filter((student) =>
          isAdvisoryStudent(
            student,
            { ...teacher, advisorySections: [section.id] },
            data.catalog
          )
        ).length,
    },
    {
      id: "status",
      header: "Status",
      accessorFn: (section) => (section.active ? "Active" : "Inactive"),
      cell: ({ row }) => (
        <Badge variant={row.original.active ? "default" : "secondary"}>
          {row.original.active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
  ]
  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Advisory classes ({sections.length})</CardTitle>
          <CardDescription>
            All sections assigned to {teacher.name}, including inactive
            sections.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            data={sections}
            label="advisory classes"
            emptyMessage="No advisory classes assigned."
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Advisory students ({students.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={[
              ...personColumns(data.catalog, "Student Number"),
              actions<Person>(undefined, (student) => (
                <StudentReports student={student} data={data} />
              )),
            ]}
            data={students}
            label="advisory students"
            emptyMessage="No students in these advisory classes."
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Advisory reports ({reports.length})</CardTitle>
          <CardDescription>
            Reports submitted by or involving students in these advisory
            classes.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ReportsTable reports={reports} data={data} />
        </CardContent>
      </Card>
    </div>
  )
}
