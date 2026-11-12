"use client"
import { type WorkspaceData } from "@/lib/workspace"
import { type AccessRole } from "@/lib/access-control"
import { PageDataTable } from "@/app/(workspace)/report-summaries/datatable"
export function PageClient({
  data,
}: {
  data: WorkspaceData
  role: AccessRole
  userName: string
}) {
  return (
    <section className="grid gap-4">
      <PageDataTable data={data} />
    </section>
  )
}
