"use client"
import { type WorkspaceData } from "@/lib/workspace"
import { type AccessRole } from "@/lib/access-control"
import { PageDataTable } from "@/app/(workspace)/school-levels/datatable"
import { type CatalogItem } from "@/lib/workspace"
import {
  useRecordEditor,
  EditorMessages,
  EditorPanel,
} from "@/components/workspace/editor"
import { Button } from "@/components/ui/button"
import { CatalogFields } from "@/components/workspace/catalog-fields"
export function PageClient({
  data,
}: {
  data: WorkspaceData
  role: AccessRole
  userName: string
}) {
  const state = useRecordEditor<CatalogItem>("school-levels")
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
          onClose={state.close}
          onSubmit={(event) =>
            state.submit(event, (form) => ({
              ...Object.fromEntries(form.entries()),
              active: form.get("active") === "on",
            }))
          }
        >
          <CatalogFields
            catalogItem={state.editor.item}
            data={data}
            module="school-levels"
          />
        </EditorPanel>
      )}
      <PageDataTable
        data={data}
        onEdit={state.edit}
        toolbarActions={
          <Button className="h-9 w-fit" onClick={() => state.edit(null)}>
            Add entry
          </Button>
        }
      />
    </section>
  )
}
