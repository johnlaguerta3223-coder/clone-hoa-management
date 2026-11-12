"use client"
import { type WorkspaceData } from "@/lib/workspace"
import { type AccessRole } from "@/lib/access-control"
import { PageDataTable } from "@/app/(workspace)/manage-clearance/datatable"
import { type StudentRecord } from "@/lib/workspace"
import {
  useRecordEditor,
  EditorMessages,
  EditorPanel,
} from "@/components/workspace/editor"
import { ClearanceFields } from "@/app/(workspace)/manage-clearance/clearance-fields"
export function PageClient({
  data,
}: {
  data: WorkspaceData
  role: AccessRole
  userName: string
}) {
  const state = useRecordEditor<StudentRecord>("manage-clearance")
  return (
    <section className="grid gap-4">
      <p className="text-sm text-muted-foreground">
        Clearance is automatic: any open case means On Hold. Once every case is
        closed, it becomes Cleared unless there is another hold.
      </p>
      <EditorMessages error={state.error} success={state.success} />

      {state.editor && (
        <EditorPanel
          key={state.editor.item?.id || "new"}
          id={state.editor.item?.id}
          title={state.editor.item ? "Edit record" : "Add record"}
          busy={state.busy}
          error={state.error}
          onClose={state.close}
          onSubmit={(event) =>
            state.submit(event, (form) => ({
              ...Object.fromEntries(form.entries()),
              hold: form.get("hold") === "on",
            }))
          }
        >
          <>
            {state.editor.item && (
              <ClearanceFields clearance={state.editor.item} />
            )}
          </>
        </EditorPanel>
      )}
      <PageDataTable data={data} onEdit={state.edit} />
    </section>
  )
}
