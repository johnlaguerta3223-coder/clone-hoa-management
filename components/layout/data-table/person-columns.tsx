"use client"

import { type ColumnDef } from "@tanstack/react-table"
import { type Person, type SchoolCatalog } from "@/lib/workspace"
import { Badge } from "@/components/ui/badge"
import { DisplayValue, isMissingValue } from "@/components/ui/display-value"
import { Avatar } from "@/components/workspace/avatar"

export function UserCell({
  person,
}: {
  person: Pick<Person, "name" | "email">
}) {
  return (
    <div className="flex items-center gap-3">
      <Avatar name={isMissingValue(person.name) ? "" : person.name} />
      <div>
        <p className="font-medium">
          <DisplayValue value={person.name} />
        </p>
        <p className="text-xs text-muted-foreground">
          <DisplayValue value={person.email} />
        </p>
      </div>
    </div>
  )
}

export function personColumns(
  catalog: SchoolCatalog,
  numberLabel: string
): ColumnDef<Person>[] {
  function schoolValue(
    person: Person,
    field: "schoolLevel" | "yearLevel" | "section"
  ) {
    if (person.role !== 4) return person[field]
    const values = person.advisorySections
      .map((id) => {
        const section = catalog.sections.find((item) => item.id === id)
        const year = catalog.yearLevels.find(
          (item) => item.id === section?.parent_id
        )
        const school = catalog.schoolLevels.find(
          (item) => item.id === year?.parent_id
        )
        return field === "section"
          ? section?.name
          : field === "yearLevel"
            ? year?.name
            : school?.name
      })
      .filter(Boolean)
    return [...new Set(values)].join(", ")
  }
  return [
    {
      id: "user",
      accessorFn: (person) => person.name + " " + person.email,
      header: "User",
      cell: ({ row }) => (
        <UserCell
          key={row.original.id + row.original.name}
          person={row.original}
        />
      ),
    },
    {
      accessorKey: "schoolId",
      header: numberLabel,
      cell: ({ row }) => <DisplayValue value={row.original.schoolId} />,
    },
    {
      id: "schoolLevel",
      header: "School Level",
      accessorFn: (person) => schoolValue(person, "schoolLevel"),
    },
    {
      id: "yearLevel",
      header: "Year / Grade Level",
      accessorFn: (person) => schoolValue(person, "yearLevel"),
    },
    {
      id: "section",
      header: "Section",
      accessorFn: (person) => schoolValue(person, "section"),
    },
    {
      id: "status",
      header: "Status",
      accessorFn: (person) => (person.active ? "Active" : "Inactive"),
      cell: ({ row }) => (
        <Badge variant={row.original.active ? "default" : "secondary"}>
          {row.original.active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
  ]
}
