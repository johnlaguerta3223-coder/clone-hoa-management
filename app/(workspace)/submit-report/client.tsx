"use client"
import { DataTable } from "@/components/layout/data-table/datatable"
import { getColumns } from "@/app/(workspace)/my-reports/columns"
import { type CatalogItem } from "@/lib/workspace"
import { type ReportStudent } from "./report-fields"
import { type Incident } from "@/lib/workspace"
import {
  useRecordEditor,
  EditorMessages,
  EditorPanel,
} from "@/components/workspace/editor"
import { Button } from "@/components/ui/button"
import { ReportFields } from "@/app/(workspace)/submit-report/report-fields"
export function PageClient({
  reports = [],
  students,
  incidentTypes,
  locations,
}: {
  reports?: Incident[]
  students: ReportStudent[]
  incidentTypes: CatalogItem[]
  locations: CatalogItem[]
}) {
  const state = useRecordEditor<Incident>(
    "submit-report",
    false,
    "Your report was submitted to the prefect. Track its progress in My Reports."
  )
  return (
    <section className="grid gap-4">
      <EditorMessages error={state.error} success={state.success} />

      {state.editor && (
        <EditorPanel
          variant="sheet"
          fullScreen
          key={state.editor.item?.id || "new"}
          id={state.editor.item?.id}
          title={"Submit an incident report"}
          busy={state.busy}
          error={state.error}
          onClose={state.close}
          onSubmit={(event) =>
            state.submit(event, (form) => {
              form.set(
                "occurred_at",
                new Date(String(form.get("occurred_at"))).toISOString()
              )
              return form
            })
          }
          submitLabel="Submit report"
        >
          <ReportFields
            students={students}
            incidentTypes={incidentTypes}
            locations={locations}
          />
        </EditorPanel>
      )}
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">
          Pending reports ({reports.length})
        </h2>
        {!state.editor && (
          <Button className="h-10 w-fit" onClick={() => state.edit(null)}>
            Submit report
          </Button>
        )}
      </div>
      <DataTable
        columns={getColumns()}
        data={reports}
        label="pending reports"
        emptyMessage="No pending reports."
      />
    </section>
  )
}
