"use client"

import { useId, useState, type FormEvent } from "react"
import {
  Dialog,
  DialogContent,
  DialogClose,
  DialogFooter,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { LoaderCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Field, FieldLabel } from "@/components/ui/field"
import { requestJson } from "@/services/api-client"
import { Mail } from "lucide-react"

export function ForgotPasswordDialog() {
  const formId = useId()
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState("")

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    event.stopPropagation()
    if (busy) return
    const email = String(
      new FormData(event.currentTarget).get("email") ?? ""
    ).trim()
    setBusy(true)
    setError("")
    try {
      await requestJson(
        "/api/auth/forgot-password",
        { method: "POST", body: JSON.stringify({ email }) },
        "Unable to send a reset email."
      )
      setSent(true)
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to send a reset email."
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="link"
          size="sm"
          className="ml-auto text-xs font-medium text-primary underline-offset-4"
        >
          Forgot password?
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] gap-0 overflow-x-hidden overflow-y-auto p-0 sm:max-w-md">
        <DialogHeader className="p-5 pr-12">
          <DialogTitle className="pr-6 text-xl font-semibold">
            Forgot password?
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Enter your email address and we’ll send you a link to change your
            password.
          </DialogDescription>
        </DialogHeader>

        {sent ? (
          <div className="space-y-4 px-5 pb-5">
            <p role="status" className="border-l-4 border-primary pl-3 text-sm">
              If an account exists for that email, a password reset link has
              been sent. Check your inbox and spam folder.
            </p>
          </div>
        ) : (
          <form id={formId} onSubmit={submit} className="space-y-4 px-5 pb-5">
            <Field>
              <FieldLabel htmlFor="reset-email">
                <Mail className="size-4" /> Email address
              </FieldLabel>
              <Input
                id="reset-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="account@gmail.com"
                maxLength={254}
                required
                disabled={busy}
              />
            </Field>
            {error && (
              <p role="alert" className="text-xs text-destructive">
                {error}
              </p>
            )}
          </form>
        )}
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">
              {sent ? "Close" : "Cancel"}
            </Button>
          </DialogClose>
          {sent ? (
            <Button
              type="button"
              variant="default"
              onClick={() => setSent(false)}
            >
              Send another email
            </Button>
          ) : (
            <Button type="submit" form={formId} disabled={busy}>
              {busy && <LoaderCircle className="animate-spin" />}
              {busy ? "Sending..." : "Send reset email"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
