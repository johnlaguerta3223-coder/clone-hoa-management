"use client"

import Image from "next/image"
import Link from "next/link"
import { ArrowRight, CalendarDays, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useNow } from "@/components/workspace/dashboard/hooks/use-now"
import type { AccessRole } from "@/lib/access-control"

interface UserBannerProps {
  name?: string | null
  role?: AccessRole
  roleLabel?: string
  totalAnnouncements?: number
  pendingPaymentsCount?: number
  unpaidCount?: number
}

export function UserBanner({
  name,
  role = 1,
  totalAnnouncements = 0,
  pendingPaymentsCount = 0,
  unpaidCount = 0,
}: UserBannerProps) {
  const now = useNow(1000)
  const firstName = name?.trim().split(" ")[0] || "User"

  let headline = `Hello ${firstName}!`
  let primaryLine = "Welcome to your HOA Management Dashboard."
  let secondaryLine = "Check out the latest community advisories and updates."
  let buttonLabel = "Read more"
  let buttonHref = "/announcements"

  if (role === 1 || role === 2) {
    headline = `Hello ${firstName}!`
    primaryLine =
      pendingPaymentsCount > 0
        ? `Today you have ${pendingPaymentsCount} pending dues payment${
            pendingPaymentsCount > 1 ? "s" : ""
          } waiting for verification.`
        : `Today you have ${totalAnnouncements} active community advisory notice${
            totalAnnouncements > 1 ? "s" : ""
          }.`
    secondaryLine =
      pendingPaymentsCount > 0
        ? "Review remittance entries and record official receipts for residences."
        : "Manage community announcements and verify neighborhood records."
    buttonLabel = pendingPaymentsCount > 0 ? "Review payments" : "View notices"
    buttonHref = pendingPaymentsCount > 0 ? "/payment-record" : "/announcements"
  } else if (role === 3) {
    headline = `Hello Collector ${firstName}!`
    primaryLine =
      unpaidCount > 0
        ? `Today you have ${unpaidCount} residence${
            unpaidCount > 1 ? "s" : ""
          } with dues pending collection.`
        : "All assigned residences are up to date."
    secondaryLine =
      pendingPaymentsCount > 0
        ? `Also you have ${pendingPaymentsCount} submitted collection record${
            pendingPaymentsCount > 1 ? "s" : ""
          } awaiting Admin approval.`
        : "Record collections and track monthly remittance status per street."
    buttonLabel = "Collector list"
    buttonHref = "/collector-payments"
  } else if (role === 4) {
    headline = `Hello ${firstName}!`
    primaryLine =
      totalAnnouncements > 0
        ? `Today you have ${totalAnnouncements} new community update${
            totalAnnouncements > 1 ? "s" : ""
          } & notices.`
        : "Welcome to your United Homeowners Residence Portal."
    secondaryLine = "Check your monthly dues history and official receipts."
    buttonLabel = "Read more"
    buttonHref = "#"
  }

  const formattedDate = now
    ? now.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : ""

  const formattedTime = now
    ? now.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      })
    : ""

  return (
    <div className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-card via-card to-accent/40 p-6 text-card-foreground shadow-sm sm:p-8 lg:p-10">
      {/* Decorative background ambient glows using system palette */}
      <div
        className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-primary/10 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute right-1/4 -bottom-16 h-64 w-64 rounded-full bg-accent/30 blur-2xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-12 -left-12 h-48 w-48 rounded-full bg-primary/5 blur-xl"
        aria-hidden="true"
      />

      <div className="relative z-10 grid items-center gap-6 lg:grid-cols-[1.25fr_0.75fr] lg:gap-8">
        {/* Left Column: Date & Time Badge, Greeting, Content, Button */}
        <div className="flex max-w-xl flex-col items-start justify-center space-y-4">
          {/* Badge changed to live Date and Time using Badge component */}
          <div className="flex flex-col items-start justify-start">
            <span className="text-2xl font-semibold">{formattedDate || "Loading date..."}</span>

            <span className="font-mono text-lg">
              {formattedTime || "Loading time..."}
            </span>
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
            {headline}
          </h1>

          <div className="space-y-1.5 text-sm leading-relaxed font-normal sm:text-base">
            <p className="font-medium text-foreground">{primaryLine}</p>
            <p className="text-muted-foreground">{secondaryLine}</p>
          </div>

          <div className="pt-2">
            <Button
              asChild
              size="lg"
              variant="default"
              className="h-10 rounded-xl px-6 text-sm font-semibold shadow-sm shadow-primary transition-all"
            >
              <Link href={buttonHref} className="gap-2">
                {buttonLabel}
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        </div>

        {/* Right Column: Office Collaboration Illustration */}
        <div className="relative flex items-center justify-center lg:justify-end">
          <div className="relative w-full max-w-[340px] drop-shadow-md sm:max-w-[400px] lg:max-w-[460px]">
            <Image
              src="/assets/banner-illustration.svg"
              alt="Team at desk illustration"
              width={500}
              height={300}
              priority
              className="h-auto w-full object-contain"
            />
          </div>
        </div>
      </div>
    </div>
  )
}
