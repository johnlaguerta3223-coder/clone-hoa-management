"use client"

import { useEffect, useState, type FormEvent } from "react"
import Link from "next/link"
import { confirmPasswordReset, verifyPasswordResetCode } from "firebase/auth"
import { Eye, EyeOff, LoaderCircle } from "lucide-react"
import { auth } from "@/lib/firebase"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Field, FieldLabel } from "@/components/ui/field"

export function ChangePasswordForm({ code }: { code: string }) {
  const [status, setStatus] = useState<
    "checking" | "ready" | "invalid" | "success"
  >("checking")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  useEffect(() => {
    let active = true
    if (!code) {
      void Promise.resolve().then(() => {
        if (active) setStatus("invalid")
      })
    } else {
      verifyPasswordResetCode(auth, code).then(
        () => {
          if (active) setStatus("ready")
        },
        () => {
          if (active) setStatus("invalid")
        }
      )
    }
    return () => {
      active = false
    }
  }, [code])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || status !== "ready") return
    const data = new FormData(event.currentTarget)
    const password = String(data.get("password") ?? "")
    setError("")
    if (password.length < 8 || password.length > 128) {
      setError("Use between 8 and 128 characters for your password.")
      return
    }
    if (password !== data.get("confirmPassword")) {
      setError("Passwords do not match.")
      return
    }
    setBusy(true)
    try {
      await confirmPasswordReset(auth, code, password)
      setStatus("success")
    } catch (error) {
      const errorCode =
        typeof error === "object" && error && "code" in error
          ? String(error.code)
          : ""
      if (
        [
          "auth/expired-action-code",
          "auth/invalid-action-code",
          "auth/user-disabled",
          "auth/user-not-found",
        ].includes(errorCode)
      ) {
        setStatus("invalid")
      } else {
        setError(
          [
            "auth/weak-password",
            "auth/password-does-not-meet-requirements",
          ].includes(errorCode)
            ? "Choose a stronger password with uppercase and lowercase letters, a number, and a symbol."
            : "Unable to change your password. Check your connection and try again."
        )
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      {status === "checking" && (
        <p role="status" className="flex items-center gap-2 text-sm">
          <LoaderCircle className="size-4 animate-spin" />
          Checking your reset link...
        </p>
      )}
      {status === "invalid" && (
        <p role="alert" className="text-sm text-destructive">
          This reset link is invalid or has expired. Return to login and select
          “Forgot password?” to request a new link.
        </p>
      )}
      {status === "success" && (
        <p role="status" className="text-sm">
          Your password has been changed. You can now sign in with your new
          password.
        </p>
      )}
      {status === "ready" && (
        <form onSubmit={submit} className="space-y-5">
          <Field>
            <FieldLabel htmlFor="new-password">New password</FieldLabel>
            <div className="relative">
              <Input
                id="new-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                className="pr-11"
                minLength={8}
                maxLength={128}
                required
                disabled={busy}
                aria-describedby="password-help"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                disabled={busy}
                className="absolute top-1/2 right-3 flex -translate-y-1/2 items-center justify-center text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
              >
                {showPassword ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </button>
            </div>
            <p id="password-help" className="text-xs text-muted-foreground">
              Use at least 8 characters.
            </p>
          </Field>
          <Field>
            <FieldLabel htmlFor="confirm-password">
              Confirm new password
            </FieldLabel>
            <div className="relative">
              <Input
                id="confirm-password"
                name="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                autoComplete="new-password"
                className="pr-11"
                minLength={8}
                maxLength={128}
                required
                disabled={busy}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                disabled={busy}
                className="absolute top-1/2 right-3 flex -translate-y-1/2 items-center justify-center text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
                aria-label={
                  showConfirmPassword
                    ? "Hide confirm password"
                    : "Show confirm password"
                }
                aria-pressed={showConfirmPassword}
              >
                {showConfirmPassword ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </button>
            </div>
          </Field>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button
            type="submit"
            size="lg"
            className="w-full text-sm"
            disabled={busy}
          >
            {busy && <LoaderCircle className="animate-spin" />}
            {busy ? "Changing password..." : "Change password"}
          </Button>
        </form>
      )}
      <Link href="/login" className="flex justify-center">
        <Button type="button" variant="link" className="text-sm">
          Back to login
        </Button>
      </Link>
    </div>
  )
}
