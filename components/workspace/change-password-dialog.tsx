"use client"
import { useId, useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Eye, EyeOff } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { EditorMessages } from "@/components/workspace/editor"
import { requestJson } from "@/services/api-client"
import { type Person } from "@/lib/workspace"

export function ChangePasswordDialog({
  person,
  onClose,
}: {
  person: Pick<Person, "id" | "name">
  onClose: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose()
      }}
    >
      <DialogContent
        className="max-h-[90dvh] overflow-y-auto sm:max-w-md"
        showCloseButton={!busy}
        onInteractOutside={(event) => event.preventDefault()}
      >
        <DialogHeader className="pr-8">
          <DialogTitle>Change password</DialogTitle>
          <DialogDescription>
            Set a new password for {person.name}. Existing sessions will be
            signed out.
          </DialogDescription>
        </DialogHeader>
        {success ? (
          <div className="grid gap-4">
            <p role="status" className="text-sm text-primary">
              Password changed successfully.
            </p>
            <div className="flex justify-end">
              <Button onClick={onClose}>Done</Button>
            </div>
          </div>
        ) : (
          <form
            className="grid max-w-xl gap-4"
            onSubmit={async (event) => {
              event.preventDefault()
              if (busy) return
              const form = event.currentTarget
              const data = new FormData(form)
              if (data.get("password") !== data.get("confirm_password")) {
                setError("Passwords do not match.")
                return
              }
              setBusy(true)
              setError("")
              try {
                await requestJson(
                  "/api/management/password",
                  {
                    method: "POST",
                    body: JSON.stringify({
                      id: person.id,
                      password: data.get("password"),
                    }),
                  },
                  "Unable to change password."
                )
                form.reset()
                setSuccess(true)
              } catch (error) {
                setError(
                  error instanceof Error
                    ? error.message
                    : "Unable to change password."
                )
              } finally {
                setBusy(false)
              }
            }}
          >
            <EditorMessages error={error} success="" />
            <fieldset disabled={busy} className="grid gap-4">
              <PasswordField label="New password" name="password" />
              <PasswordField
                label="Confirm new password"
                name="confirm_password"
              />
            </fieldset>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={onClose}
              >
                Cancel
              </Button>
              <Button disabled={busy}>
                {busy ? "Changing…" : "Change password"}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

function PasswordField({ label, name }: { label: string; name: string }) {
  const [visible, setVisible] = useState(false)
  const id = useId()
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          className="pr-11"
          type={visible ? "text" : "password"}
          name={name}
          autoComplete="new-password"
          minLength={8}
          maxLength={128}
          required
        />
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          className="absolute top-1/2 right-1 -translate-y-1/2"
          aria-label={(visible ? "Hide " : "Show ") + label.toLowerCase()}
          aria-pressed={visible}
          aria-controls={id}
          onClick={() => setVisible((value) => !value)}
        >
          {visible ? <EyeOff /> : <Eye />}
        </Button>
      </div>
    </div>
  )
}
