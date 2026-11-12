"use client"

import { useId, useState, type ReactNode } from "react"
import { Mail, MessageSquare } from "lucide-react"
import { Button } from "@/components/ui/button"
import { RecordDialog } from "@/components/workspace/record-dialog"
import { Field, control } from "@/components/workspace/field"
import { requestJson } from "@/services/api-client"
import type { Person } from "@/lib/workspace"

export function ParentMessageButtons({
  student,
  renderTrigger,
}: {
  student: Person
  renderTrigger?: (open: (channel: "email" | "sms") => void) => ReactNode
}) {
  const formId = useId()
  const [channel, setChannel] = useState<"email" | "sms" | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const contact = student.emergencyContact
  if (student.role !== 5 || !contact) return null
  const recipient =
    channel === "email" ? contact.mother_email : contact.mother_phone_number
  function open(value: "email" | "sms") {
    setError("")
    setSuccess("")
    setChannel(value)
  }
  return (
    <div className="grid gap-2">
      {renderTrigger ? (
        renderTrigger(open)
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={!contact.mother_email}
            onClick={() => open("email")}
          >
            <Mail /> Send email
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!contact.mother_phone_number}
            onClick={() => open("sms")}
          >
            <MessageSquare /> Send text message
          </Button>
        </div>
      )}
      {!renderTrigger &&
        (!contact.mother_email || !contact.mother_phone_number) && (
          <p className="text-xs text-muted-foreground">
            Add the mother&apos;s email or phone in Edit record to enable the
            corresponding button.
          </p>
        )}
      {success && (
        <p
          role="status"
          className="text-sm text-emerald-700 dark:text-emerald-300"
        >
          {success}
        </p>
      )}
      {channel && (
        <RecordDialog
          description={
            "Review the recipient and compose your message before sending."
          }
          footer={
            <>
              {" "}
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => setChannel(null)}
              >
                Cancel
              </Button>
              <Button type="submit" form={formId} disabled={busy}>
                {busy
                  ? "Sending…"
                  : channel === "email"
                    ? "Send email"
                    : "Send text message"}
              </Button>{" "}
            </>
          }
          title={channel === "email" ? "Email mother" : "Text mother"}
          busy={busy}
          onClose={() => setChannel(null)}
        >
          <form
            id={formId}
            className="grid gap-4"
            onSubmit={async (event) => {
              event.preventDefault()
              if (busy) return
              const form = new FormData(event.currentTarget)
              setBusy(true)
              setError("")
              try {
                const result = await requestJson<{ message: string }>(
                  "/api/parent-messages",
                  {
                    method: "POST",
                    body: JSON.stringify({
                      student_id: student.id,
                      channel,
                      subject: form.get("subject") || "Student Wellbeing",
                      message: form.get("message"),
                    }),
                  },
                  "Unable to send message."
                )
                setSuccess(result.message)
                setChannel(null)
              } catch (error) {
                setError(
                  error instanceof Error
                    ? error.message
                    : "Unable to send message."
                )
              } finally {
                setBusy(false)
              }
            }}
          >
            <p className="text-sm">
              To: {contact.mother_name || "Mother"} — {recipient}
              <br />
              Student: {student.name}
            </p>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <fieldset disabled={busy} className="grid gap-4">
              {channel === "email" && (
                <Field label="Subject">
                  <input
                    className={control}
                    name="subject"
                    required
                    maxLength={150}
                    defaultValue="Student Wellbeing — Parent contact"
                  />
                </Field>
              )}
              <Field label="Message">
                <textarea
                  className={`${control} min-h-40`}
                  name="message"
                  required
                  maxLength={channel === "sms" ? 1000 : 3000}
                  defaultValue={`Good day. Please contact the Student Wellbeing office regarding ${student.name}. Contact number: 07674021182.`}
                />
              </Field>
              <p className="text-xs text-muted-foreground">
                Review the recipient and message before sending.
              </p>
            </fieldset>
          </form>
        </RecordDialog>
      )}
    </div>
  )
}
