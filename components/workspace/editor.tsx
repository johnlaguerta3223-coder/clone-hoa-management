"use client"

import { useId, useState, type FormEvent, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { RecordSheet } from "@/components/workspace/record-sheet"
import { RecordDialog } from "@/components/workspace/record-dialog"
import { Button } from "@/components/ui/button"
import { requestJson } from "@/services/api-client"

export function useRecordEditor<T>(
  resource: string,
  initiallyOpen = false,
  successMessage = "Changes saved."
) {
  const router = useRouter()
  const [editor, setEditor] = useState<{ item: T | null } | null>(
    initiallyOpen ? { item: null } : null
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  function edit(item: T | null) {
    setError("")
    setSuccess("")
    setEditor({ item })
  }
  async function submit(
    event: FormEvent<HTMLFormElement>,
    serialize: (form: FormData) => Record<string, unknown> | FormData
  ) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError("")
    setSuccess("")
    try {
      const payload = serialize(form)
      await requestJson(
        `/api/management/${resource}`,
        {
          method: "POST",
          body: payload instanceof FormData ? payload : JSON.stringify(payload),
        },
        "Unable to save changes."
      )
      setSuccess(successMessage)
      setEditor(null)
      router.refresh()
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to save changes."
      )
    } finally {
      setBusy(false)
    }
  }
  return {
    editor,
    busy,
    error,
    success,
    edit,
    close: () => setEditor(null),
    submit,
  }
}

export function EditorMessages({
  error,
  success,
}: {
  error: string
  success: string
}) {
  return (
    <>
      {error && (
        <p
          role="alert"
          className="rounded-lg bg-destructive/10 p-4 text-sm text-destructive"
        >
          {error}
        </p>
      )}
      {success && (
        <p
          role="status"
          className="rounded-lg bg-emerald-500/10 p-4 text-sm text-emerald-700 dark:text-emerald-300"
        >
          {success}
        </p>
      )}
    </>
  )
}

export function EditorPanel({
  id,
  variant = "dialog",
  fullScreen = false,
  title = "Edit record",
  description = "Update the details below. Save your changes when you are done.",
  busy,
  onClose,
  onSubmit,
  children,
  submitLabel = "Save changes",
  error = "",
  footer,
}: {
  id?: string
  variant?: "dialog" | "sheet"
  fullScreen?: boolean
  title?: string
  description?: string
  busy: boolean
  onClose: () => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  children: ReactNode
  submitLabel?: string
  error?: string
  footer?: ReactNode
}) {
  const formId = useId()
  const Container = variant === "sheet" ? RecordSheet : RecordDialog
  return (
    <Container
      {...(variant === "sheet" ? { fullScreen } : {})}
      title={title}
      description={description}
      busy={busy}
      onClose={onClose}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button type="submit" form={formId} disabled={busy}>
            {busy ? "Saving?" : submitLabel}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={onSubmit} className="grid gap-4">
        <EditorMessages error={error} success="" />
        <fieldset disabled={busy} className="grid gap-4 md:grid-cols-2">
          {id && <input type="hidden" name="id" value={id} />}
          {children}
        </fieldset>
      </form>
      {footer && <div className="mt-5 border-t pt-5">{footer}</div>}
    </Container>
  )
}
