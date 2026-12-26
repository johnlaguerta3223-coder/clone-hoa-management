"use client"

import Link from "next/link"
import { LoaderCircle, LockIcon, LogIn, UserRound } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { AuthCardHeader } from "@/components/common/auth-card-header"
import { ForgotPasswordDialog } from "@/components/common/forgot-password-dialog"
import { PasswordInput } from "@/components/common/password-input"
import { useLogin } from "@/hooks/use-login"
import { cn } from "@/lib/utils"

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<typeof Card>) {
  const { error, handleSubmit, isSubmitting } = useLogin()

  return (
    <Card
      className={cn(
        "",
        className
      )}
      {...props}
    >
      <AuthCardHeader
        eyebrow="Welcome back"
        title="Hello again!"
        description="Sign in to continue to your account."
      />

      <CardContent className="py-3">
        <form onSubmit={handleSubmit}>
          <FieldGroup className="gap-3">
            <Field>
              <FieldLabel htmlFor="email">
                <UserRound className="size-4" />
                Email / Username
              </FieldLabel>
              <Input
                id="email"
                name="email"
                type="text"
                placeholder="account@gmail.com or username"
                autoComplete="username"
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
              <PasswordInput
                id="password"
                name="password"
                autoComplete="current-password"
                placeholder="Password"
                required
                disabled={isSubmitting}
              />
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
              className="w-full text-sm uppercase tracking-widest font-medium mt-3"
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
          </FieldGroup>
        </form>
      </CardContent>

      <CardFooter className="justify-center">
        <FieldDescription className="text-center text-xs">
          Don&apos;t have a residence account?{" "}
          <Button asChild variant="link" size="sm" className="px-1 text-xs">
            <Link href="/register">Register Account</Link>
          </Button>
        </FieldDescription>
      </CardFooter>
    </Card>
  )
}
