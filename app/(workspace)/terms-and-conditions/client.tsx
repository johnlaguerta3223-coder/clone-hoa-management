"use client"
import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Field, FieldLabel } from "@/components/ui/field"
import { requestJson } from "@/services/api-client"
import type { Terms } from "@/lib/terms"

export function TermsEditor({
  initialTerms,
  canEdit = true,
}: {
  initialTerms: Terms | null
  canEdit?: boolean
}) {
  const [title, setTitle] = useState(
    initialTerms?.title ?? "Terms and Service Agreement"
  )
  const [content, setContent] = useState(initialTerms?.content ?? "")
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || !canEdit) return
    setBusy(true)
    setError("")
    setMessage("")
    try {
      await requestJson(
        "/api/terms",
        { method: "PUT", body: JSON.stringify({ title, content }) },
        "Unable to publish terms."
      )
      setMessage(
        "Agreement published. New registrations will use this version."
      )
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to publish terms."
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <form
      onSubmit={submit}
      className="max-w-3xl space-y-5 rounded-xl border bg-card p-6"
    >
      <p className="text-sm text-muted-foreground">
        Publish the terms and service agreement for the HOA management system.
        Each publication keeps a copy of the previous versions.
      </p>
      <Field>
        <FieldLabel htmlFor="terms-title">Agreement title</FieldLabel>
        <Input
          id="terms-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={150}
          required
          disabled={busy || !canEdit}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="terms-content">Terms and conditions</FieldLabel>
        <textarea
          id="terms-content"
          className="min-h-96 w-full rounded-md border bg-background p-3 text-sm disabled:opacity-70"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          maxLength={50000}
          required
          disabled={busy || !canEdit}
        />
        <p className="text-xs text-muted-foreground">
          Plain text. Line breaks are preserved.
        </p>
      </Field>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}
      {canEdit && (
        <Button disabled={busy} type="submit">
          {busy ? "Publishing..." : "Publish agreement"}
        </Button>
      )}
    </form>
  )
}
