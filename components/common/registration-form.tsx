"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import {
  IdCard,
  LoaderCircle,
  LockIcon,
  Mail,
  UserPlus,
  UserRound,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { AuthCardHeader } from "@/components/common/auth-card-header"
import { PasswordInput } from "@/components/common/password-input"
import { RegistrationTerms } from "@/components/common/registration-terms"
import { cn } from "@/lib/utils"
import { requestJson } from "@/services/api-client"
import { signInStudent } from "@/services/auth-service"

const USERNAME_PATTERN = "^[A-Za-z0-9._\\-]+$"

type RegisteredPrompt = {
  email: string
  password: string
  residenceName: string
  registrationNo: string
}

export function RegistrationForm({
  className,
  ...props
}: React.ComponentProps<typeof Card>) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [acceptedTermsVersion, setAcceptedTermsVersion] = useState("")
  const [registeredPrompt, setRegisteredPrompt] =
    useState<RegisteredPrompt | null>(null)
  const [continuingToDashboard, setContinuingToDashboard] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setError("")

    const formData = new FormData(event.currentTarget)
    const registration_no = String(formData.get("registration_no") ?? "").trim()
    const email = String(formData.get("email") ?? "").trim()
    const username = String(formData.get("username") ?? "").trim()
    const password = String(formData.get("password") ?? "")
    const confirm_password = String(formData.get("confirm_password") ?? "")

    if (password !== confirm_password) {
      setError("Passwords do not match.")
      return
    }

    if (!acceptedTermsVersion) {
      setError(
        "Please read and accept the Terms and Conditions before registering."
      )
      return
    }

    setBusy(true)
    try {
      const response = await requestJson<{
        success: boolean
        residenceName: string
        registrationNo: string
      }>(
        "/api/auth/register-residence",
        {
          method: "POST",
          body: JSON.stringify({
            registration_no,
            email,
            username,
            password,
            confirm_password,
            terms_accepted: true,
            terms_version: acceptedTermsVersion,
          }),
        },
        "Unable to register residence account."
      )

      setRegisteredPrompt({
        email,
        password,
        residenceName: response.residenceName,
        registrationNo: response.registrationNo,
      })
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to register residence account."
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleContinueToDashboard() {
    if (!registeredPrompt || continuingToDashboard) return
    setContinuingToDashboard(true)
    setError("")
    try {
      await signInStudent(registeredPrompt.email, registeredPrompt.password)
      router.replace("/dashboard")
      router.refresh()
    } catch {
      setRegisteredPrompt(null)
      router.push("/login")
    } finally {
      setContinuingToDashboard(false)
    }
  }

  function handleTryLogin() {
    setRegisteredPrompt(null)
    router.push("/login")
  }

  return (
    <Card
      className={cn(
        "",
        className
      )}
      {...props}
    >
      <AuthCardHeader
        eyebrow="Create Residence Account"
        title="Registration Form"
        description="Enter your DHSUD-NCR Registration No. to register your residence account."
      />

      <CardContent className="py-3">
        <form onSubmit={handleSubmit}>
          <FieldGroup className="gap-3">
            <Field>
              <FieldLabel htmlFor="reg-DHSUD-NCR">
                <IdCard className="size-4" />
                DHSUD-NCR Registration No.:
              </FieldLabel>
              <Input
                id="reg-DHSUD-NCR"
                name="registration_no"
                type="text"
                placeholder="Enter DHSUD-NCR Registration No."
                required
                disabled={busy}
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="reg-email">
                <Mail className="size-4" />
                Email
              </FieldLabel>
              <Input
                id="reg-email"
                name="email"
                type="email"
                placeholder="residence@example.com"
                autoComplete="email"
                required
                disabled={busy}
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="reg-username">
                <UserRound className="size-4" />
                Username
              </FieldLabel>
              <Input
                id="reg-username"
                name="username"
                type="text"
                placeholder="username"
                autoComplete="username"
                minLength={3}
                maxLength={80}
                pattern={USERNAME_PATTERN}
                title="Use letters, numbers, dots, underscores, or hyphens."
                required
                disabled={busy}
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="reg-password">
                <LockIcon className="size-4" />
                Password
              </FieldLabel>
              <PasswordInput
                id="reg-password"
                name="password"
                autoComplete="new-password"
                placeholder="At least 8 characters"
                minLength={8}
                maxLength={128}
                required
                disabled={busy}
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="reg-confirm-password">
                <LockIcon className="size-4" />
                Confirm password
              </FieldLabel>
              <PasswordInput
                id="reg-confirm-password"
                name="confirm_password"
                autoComplete="new-password"
                placeholder="Repeat password"
                minLength={8}
                maxLength={128}
                toggleLabel="confirm password"
                required
                disabled={busy}
              />
            </Field>

            <RegistrationTerms
              acceptedVersion={acceptedTermsVersion}
              onAccept={(version) => {
                setAcceptedTermsVersion(version)
                if (version) setError("")
              }}
              disabled={busy}
            />

            {error && (
              <p
                className="rounded-lg bg-destructive/10 px-3.5 py-3 text-xs text-destructive"
                role="alert"
              >
                {error}
              </p>
            )}

            <Button
              className="w-full text-sm mt-3"
              size="lg"
              type="submit"
              disabled={busy}
            >
              {busy ? (
                <>
                  Verifying &amp; Registering...
                  <LoaderCircle className="animate-spin" aria-hidden="true" />
                </>
              ) : (
                <>
                  Register
                  <UserPlus aria-hidden="true" />
                </>
              )}
            </Button>
          </FieldGroup>
        </form>
      </CardContent>

      <CardFooter className="justify-center">
        <FieldDescription className="text-center text-xs">
          Already have an account?{" "}
          <Button asChild variant="link" size="sm" className="px-1 text-xs">
            <Link href="/login">Back to Login</Link>
          </Button>
        </FieldDescription>
      </CardFooter>

      {registeredPrompt && (
        <Dialog open onOpenChange={() => {}}>
          <DialogContent showCloseButton={false} className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Residence Account Registered</DialogTitle>
              <DialogDescription>
                DHSUD-NCR Registration No.{" "}
                <span className="font-semibold text-foreground">
                  {registeredPrompt.registrationNo}
                </span>{" "}
                ({registeredPrompt.residenceName}) has been verified and your
                Residence account is ready. Would you like to continue directly
                to the Dashboard or try signing in on the Login page?
              </DialogDescription>
            </DialogHeader>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                disabled={continuingToDashboard}
                onClick={handleTryLogin}
              >
                Try account to login
              </Button>
              <Button
                type="button"
                disabled={continuingToDashboard}
                onClick={handleContinueToDashboard}
              >
                {continuingToDashboard ? (
                  <>
                    Opening dashboard…
                    <LoaderCircle className="animate-spin" />
                  </>
                ) : (
                  "Continue to dashboard"
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </Card>
  )
}
