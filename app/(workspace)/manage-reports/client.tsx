"use client"
import { DEFAULT_OFFENSE_ACTIONS, type OffensePolicy } from "@/lib/offenses"
import { type WorkspaceData } from "@/lib/workspace"
import { type AccessRole } from "@/lib/access-control"
import { PageDataTable } from "@/app/(workspace)/manage-reports/datatable"
import { type Incident } from "@/lib/workspace"
import {
  useRecordEditor,
  EditorMessages,
  EditorPanel,
} from "@/components/workspace/editor"
import { ReviewFields } from "@/app/(workspace)/manage-reports/review-fields"
import { ParentMessageButtons } from "@/components/workspace/parent-message-buttons"
export function PageClient({
  policy = { actions: [...DEFAULT_OFFENSE_ACTIONS] },
  data,
  role,
}: {
  policy?: OffensePolicy
  data: WorkspaceData
  role: AccessRole
  userName: string
}) {
  const state = useRecordEditor<Incident>("manage-reports")
  return (
    <section className="grid gap-4">
      <EditorMessages error={state.error} success={state.success} />

      {state.editor && (
        <EditorPanel
          key={state.editor.item?.id || "new"}
          id={state.editor.item?.id}
          title={state.editor.item ? "Edit record" : "Add record"}
          busy={state.busy}
          error={state.error}
          footer={
            <div className="grid gap-4">
              {data.people
                .filter(
                  (person) =>
                    person.role === 5 &&
                    [
                      state.editor?.item?.victim_id,
                      state.editor?.item?.suspect_id,
                    ].includes(person.id)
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
          }
          onClose={state.close}
          onSubmit={(event) =>
            state.submit(event, (form) => ({
              ...Object.fromEntries(form.entries()),
              offense_confirmed: form.get("offense_confirmed") === "on",
            }))
          }
        >
          <>
            {state.editor.item && (
              <ReviewFields
                reports={data.reports}
                policy={policy}
                report={state.editor.item}
                students={data.people.filter((person) => person.role === 5)}
              />
            )}
          </>
        </EditorPanel>
      )}
      <PageDataTable data={data} onEdit={role <= 2 ? state.edit : undefined} />
    </section>
  )
}
