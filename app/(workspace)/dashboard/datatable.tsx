"use client"
import { DataTable } from "@/components/layout/data-table/datatable"
import { reportColumns } from "@/app/(workspace)/dashboard/columns"
import { type Incident } from "@/lib/workspace"
export function RecentReportsTable({ reports }: { reports: Incident[] }) {
  return (
    <DataTable
      columns={reportColumns}
      data={reports}
      label="reports"
      pageSize={5}
      emptyMessage="No reports to display yet."
    />
  )
}
