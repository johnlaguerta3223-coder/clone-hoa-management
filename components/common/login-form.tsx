"use client"

import Image from "next/image"
import { useRouter } from "next/navigation"
import { useState } from "react"
import {
  LoaderCircle,
  UserRound,
  LockIcon,
  EyeOff,
  Eye,
  LogIn,
  House,
  IdCard,
  Mail,
  UserPlus,
} from "lucide-react"

import { Button } from "@/components/ui/button"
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
import { useLogin } from "@/hooks/use-login"
import { ForgotPasswordDialog } from "@/components/common/forgot-password-dialog"
import { RegistrationTerms } from "@/components/common/registration-terms"
import { cn } from "@/lib/utils"
import { AnimatedThemeToggler } from "@/components/layout/animated-theme-toggler"
import { requestJson } from "@/services/api-client"
import { signInStudent } from "@/services/auth-service"

const USERNAME_PATTERN = "^[A-Za-z0-9._\\-]+$"

export function LoginForm({
  className,
  defaultMode = "login",
  ...props
}: React.ComponentProps<"div"> & {
  defaultMode?: "login" | "register"
}) {
  const router = useRouter()
  const { error, handleSubmit, isSubmitting } = useLogin()
  const [mode, setMode] = useState<"login" | "register">(defaultMode)
  const [showPassword, setShowPassword] = useState(false)

  // Residence registration state
  const [regBusy, setRegBusy] = useState(false)
  const [regError, setRegError] = useState("")
  const [showRegPassword, setShowRegPassword] = useState(false)
  const [showRegConfirm, setShowRegConfirm] = useState(false)
  const [acceptedTermsVersion, setAcceptedTermsVersion] = useState("")
  const [registeredPrompt, setRegisteredPrompt] = useState<{
    email: string
    password: string
    residenceName: string
    registrationNo: string
  } | null>(null)
  const [continuingToDashboard, setContinuingToDashboard] = useState(false)

  async function handleRegisterSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (regBusy) return
    setRegError("")

    const formData = new FormData(event.currentTarget)
    const registration_no = String(formData.get("registration_no") ?? "").trim()
    const email = String(formData.get("email") ?? "").trim()
    const username = String(formData.get("username") ?? "").trim()
    const password = String(formData.get("password") ?? "")
    const confirm_password = String(formData.get("confirm_password") ?? "")

    if (password !== confirm_password) {
      setRegError("Passwords do not match.")
      return
    }

    if (!acceptedTermsVersion) {
      setRegError(
        "Please read and accept the Terms and Conditions before registering."
      )
      return
    }

    setRegBusy(true)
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
      setRegError(
        err instanceof Error
          ? err.message
          : "Unable to register residence account."
      )
    } finally {
      setRegBusy(false)
    }
  }

  async function handleContinueToDashboard() {
    if (!registeredPrompt || continuingToDashboard) return
    setContinuingToDashboard(true)
    setRegError("")
    try {
      await signInStudent(registeredPrompt.email, registeredPrompt.password)
      router.replace("/dashboard")
      router.refresh()
    } catch (err) {
      setRegError(
        err instanceof Error
          ? err.message
          : "Unable to sign in automatically. Please sign in on the login screen."
      )
      setRegisteredPrompt(null)
      setMode("login")
    } finally {
      setContinuingToDashboard(false)
    }
  }

  function handleTryLogin() {
    setRegisteredPrompt(null)
    setRegError("")
    if (defaultMode === "register") {
      router.push("/login")
    } else {
      setMode("login")
    }
  }

  return (
    <div className={cn("relative", className)} {...props}>
      <div className="absolute -top-5 right-0">
        <AnimatedThemeToggler />
      </div>

      <div className="mb-8 text-start">
        <div className="relative z-10 flex items-center gap-3 lg:hidden">
          <Image
            src="/logo.svg"
            alt="logo"
            width={200}
            height={200}
            className="size-22 rounded-full border-2 border-primary object-fill object-top"
            draggable={false}
          />
        </div>
        <p className="mt-3 mb-3 flex items-center gap-1.5 text-xs font-semibold tracking-[0.18em] text-primary uppercase">
          <House className="inline-block size-4" />
          {mode === "login" ? "Welcome back" : "Residence Registration"}
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          {mode === "login" ? "Hello again!" : "Create Residence Account"}
        </h1>
        <p className="text-sm leading-5 text-muted-foreground">
          {mode === "login"
            ? "Sign in to continue to your account."
            : "Enter your DSHUD NCR Registration No. to register your residence account."}
        </p>
      </div>

      {mode === "login" ? (
        <form onSubmit={handleSubmit}>
          <FieldGroup className="gap-5">
            <Field>
              <FieldLabel htmlFor="email">
                <UserRound className="size-4" />
                Email or username
              </FieldLabel>
              <Input
                id="email"
                name="email"
                type="text"
                placeholder="account@gmail.com or username"
                autoComplete="username"
                className="h-10 px-3.5"
                required
                disabled={isSubmitting}
              />
            </Field>

            <Field>
              <div className="flex items-center">
                <FieldLabel htmlFor="password">
                  <LockIcon className="size-4" />
                  Password
                </FieldLabel>

                <ForgotPasswordDialog />
              </div>

              <div className="relative">
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Password"
                  className="h-10 px-3.5 pr-11"
                  required
                  disabled={isSubmitting}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  disabled={isSubmitting}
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
            </Field>

            {error && (
              <p
                className="rounded-lg bg-destructive/10 px-3.5 py-3 text-xs text-destructive"
                role="alert"
              >
                {error}
              </p>
            )}

            <Button
              className="w-full rounded-md text-sm tracking-widest uppercase shadow-sm"
              size="lg"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  Signing in...
                  <LoaderCircle className="animate-spin" aria-hidden="true" />
                </>
              ) : (
                <>
                  Login
                  <LogIn aria-hidden="true" />
                </>
              )}
            </Button>

            <FieldDescription className="text-center text-xs">
              Don&apos;t have a residence account?{" "}
              <Button
                type="button"
                variant="link"
                size="sm"
                className="px-1 text-xs"
                onClick={() => {
                  setRegError("")
                  setMode("register")
                }}
              >
                Register Account
              </Button>
            </FieldDescription>
          </FieldGroup>
        </form>
      ) : (
        <form onSubmit={handleRegisterSubmit}>
          <FieldGroup className="gap-4">
            <Field>
              <FieldLabel htmlFor="reg-dshud">
                <IdCard className="size-4" />
                DSHUD NCR Registration No.:
              </FieldLabel>
              <Input
                id="reg-dshud"
                name="registration_no"
                type="text"
                placeholder="Enter DSHUD NCR Registration No."
                className="h-10 px-3.5"
                required
                disabled={regBusy}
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
                className="h-10 px-3.5"
                required
                disabled={regBusy}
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
                className="h-10 px-3.5"
                required
                disabled={regBusy}
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="reg-password">
                <LockIcon className="size-4" />
                Password
              </FieldLabel>
              <div className="relative">
                <Input
                  id="reg-password"
                  name="password"
                  type={showRegPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  minLength={8}
                  maxLength={128}
                  className="h-10 px-3.5 pr-11"
                  required
                  disabled={regBusy}
                />
                <button
                  type="button"
                  onClick={() => setShowRegPassword((prev) => !prev)}
                  disabled={regBusy}
                  className="absolute top-1/2 right-3 flex -translate-y-1/2 items-center justify-center text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
                  aria-label={
                    showRegPassword ? "Hide password" : "Show password"
                  }
                  aria-pressed={showRegPassword}
                >
                  {showRegPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
            </Field>

            <Field>
              <FieldLabel htmlFor="reg-confirm-password">
                <LockIcon className="size-4" />
                Confirm password
              </FieldLabel>
              <div className="relative">
                <Input
                  id="reg-confirm-password"
                  name="confirm_password"
                  type={showRegConfirm ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Repeat password"
                  minLength={8}
                  maxLength={128}
                  className="h-10 px-3.5 pr-11"
                  required
                  disabled={regBusy}
                />
                <button
                  type="button"
                  onClick={() => setShowRegConfirm((prev) => !prev)}
                  disabled={regBusy}
                  className="absolute top-1/2 right-3 flex -translate-y-1/2 items-center justify-center text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
                  aria-label={
                    showRegConfirm
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                  aria-pressed={showRegConfirm}
                >
                  {showRegConfirm ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
            </Field>

            <RegistrationTerms
              acceptedVersion={acceptedTermsVersion}
              onAccept={(version) => {
                setAcceptedTermsVersion(version)
                if (version) setRegError("")
              }}
              disabled={regBusy}
            />

            {regError && (
              <p
                className="rounded-lg bg-destructive/10 px-3.5 py-3 text-xs text-destructive"
                role="alert"
              >
                {regError}
              </p>
            )}

            <Button
              className="w-full rounded-md text-sm tracking-widest uppercase shadow-sm"
              size="lg"
              type="submit"
              disabled={regBusy}
            >
              {regBusy ? (
                <>
                  Verifying & Registering...
                  <LoaderCircle className="animate-spin" aria-hidden="true" />
                </>
              ) : (
                <>
                  Register Residence
                  <UserPlus aria-hidden="true" />
                </>
              )}
            </Button>

            <FieldDescription className="text-center text-xs">
              Already have an account?{" "}
              <Button
                type="button"
                variant="link"
                size="sm"
                className="px-1 text-xs"
                onClick={() => {
                  if (defaultMode === "register") {
                    router.push("/login")
                  } else {
                    setMode("login")
                  }
                }}
              >
                Back to Login
              </Button>
            </FieldDescription>
          </FieldGroup>
        </form>
      )}

      {registeredPrompt && (
        <Dialog open onOpenChange={() => {}}>
          <DialogContent showCloseButton={false} className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Residence Account Registered</DialogTitle>
              <DialogDescription>
                DSHUD NCR Registration No.{" "}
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
    </div>
  )
}
