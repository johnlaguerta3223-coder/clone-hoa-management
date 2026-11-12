"use client"
import { type ColumnDef } from "@tanstack/react-table"
import { type Person, type SchoolCatalog } from "@/lib/workspace"
import { actions } from "@/components/layout/data-table/actions-column"
import { personColumns } from "@/components/layout/data-table/person-columns"
export function getColumns(
  catalog: SchoolCatalog,
  edit?: (person: Person) => void
): ColumnDef<Person>[] {
  return [...personColumns(catalog, "Employee Number"), actions(edit)]
}
