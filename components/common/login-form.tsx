"use client"

import Link from "next/link"
import Image from "next/image"
import {
  LoaderCircle,
  UserRound,
  LockIcon,
  EyeOff,
  Eye,
  GraduationCap,
  LogIn,
  House,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useLogin } from "@/hooks/use-login"
import { ForgotPasswordDialog } from "@/components/common/forgot-password-dialog"
import { cn } from "@/lib/utils"
import { AnimatedThemeToggler } from "@/components/layout/animated-theme-toggler"
import { useState } from "react"

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const { error, handleSubmit, isSubmitting } = useLogin()
  const [showPassword, setShowPassword] = useState(false)

  return (
    <div className={cn("relative", className)} {...props}>
      <div className="absolute -top-5 right-0">
        <AnimatedThemeToggler />
      </div>

      <div className="mb-9 text-start">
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
        <p className="mt-3 mb-4 flex items-center gap-1.5 text-xs font-semibold tracking-[0.18em] text-primary uppercase">
          <House className="inline-block size-4" />
          Welcome back
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">Hello again!</h1>
        <p className="max-w-xs text-sm leading-4 text-muted-foreground">
          Sign in to continue to your account.
        </p>
      </div>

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
            Don&apos;t have an account?{" "}
            <Link href="/register">
              <Button variant="link" size="sm" className="text-xs">
                Register Account
              </Button>
            </Link>
          </FieldDescription>
        </FieldGroup>
      </form>
    </div>
  )
}
