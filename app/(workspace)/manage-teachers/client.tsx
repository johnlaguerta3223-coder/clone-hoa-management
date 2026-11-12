"use client"
import { AddAccountSheet } from "@/components/workspace/add-account-sheet"
import { type WorkspaceData } from "@/lib/workspace"
import { type AccessRole } from "@/lib/access-control"
import { PageDataTable } from "@/app/(workspace)/manage-teachers/datatable"
import { type Person } from "@/lib/workspace"
import { useRecordEditor, EditorMessages } from "@/components/workspace/editor"

import { AccountEditor } from "@/components/workspace/account-editor"
export function PageClient({
  data,
}: {
  data: WorkspaceData
  role: AccessRole
  userName: string
}) {
  const state = useRecordEditor<Person>("manage-teachers")
  return (
    <section className="grid gap-4">
      <EditorMessages error={state.error} success={state.success} />

      {state.editor?.item && (
        <AccountEditor
          key={state.editor.item.id}
          person={state.editor.item}
          data={data}
          module="manage-teachers"
          busy={state.busy}
          error={state.error}
          onClose={state.close}
          onSubmit={state.submit}
        />
      )}
      <PageDataTable
        data={data}
        onEdit={state.edit}
        toolbarActions={
          <AddAccountSheet
            module="manage-teachers"
            label="teacher"
            data={data}
          />
        }
      />
    </section>
  )
}
