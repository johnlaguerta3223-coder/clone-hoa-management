"use client"
import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { type OffensePolicy } from "@/lib/offenses"
import { Field, control } from "@/components/workspace/field"
import { EditorMessages } from "@/components/workspace/editor"
import { Button } from "@/components/ui/button"
import { requestJson } from "@/services/api-client"
export function PolicyEditor({ policy }: { policy: OffensePolicy }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [success, setSuccess] = useState("")
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError("")
    setSuccess("")
    try {
      await requestJson(
        "/api/management/offense-policy",
        {
          method: "POST",
          body: JSON.stringify({ actions: form.getAll("action") }),
        },
        "Unable to save offense policy."
      )
      setSuccess("Offense policy saved.")
      router.refresh()
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to save offense policy."
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="grid max-w-3xl gap-4">
      <p className="text-sm text-muted-foreground">
        These example actions are guidance for the prefect. Adapt them to the
        school handbook. Only confirmed, resolved offenses count, separately for
        each student and incident type. The fourth action also applies to later
        offenses.
      </p>
      <EditorMessages error={error} success={success} />
      <form onSubmit={save}>
        <fieldset disabled={busy} className="grid gap-4 rounded-xl border p-5">
          {policy.actions.map((action, index) => (
            <Field
              key={index}
              label={
                [
                  "First offense",
                  "Second offense",
                  "Third offense",
                  "Fourth and repeated offenses",
                ][index]
              }
            >
              <textarea
                className={control + " min-h-20"}
                name="action"
                defaultValue={action}
                required
                minLength={3}
                maxLength={1000}
              />
            </Field>
          ))}
          <Button type="submit" className="w-fit">
            {busy ? "Saving..." : "Save offense policy"}
          </Button>
        </fieldset>
      </form>
    </section>
  )
}
