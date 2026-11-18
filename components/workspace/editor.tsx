"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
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
          body:
            payload instanceof FormData ? payload : JSON.stringify(payload),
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
