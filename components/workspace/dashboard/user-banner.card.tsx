"use client"

import Link from "next/link"
import { ArrowRight, CalendarDays, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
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
  roleLabel,
  totalAnnouncements = 0,
  pendingPaymentsCount = 0,
  unpaidCount = 0,
}: UserBannerProps) {
  const now = useNow(1000)
  const firstName = name?.trim().split(" ")[0] || "User"

  let headline = `Hello ${firstName}!`
  let summaryLine = "Welcome to the UHVHAI Transaction Terminal System."
  let buttonLabel = "View notices"
  let buttonHref = "/announcements"

  if (role === 1 || role === 2 || role === 3) {
    summaryLine =
      pendingPaymentsCount > 0
        ? `${pendingPaymentsCount} pending payment${
            pendingPaymentsCount > 1 ? "s" : ""
          } waiting for verification · ${totalAnnouncements} active notice${
            totalAnnouncements === 1 ? "" : "s"
          }.`
        : `${totalAnnouncements} active community advisory notice${
            totalAnnouncements === 1 ? "" : "s"
          } · Monitor collections, standing, and operating expenses.`
    buttonLabel = pendingPaymentsCount > 0 ? "Review payments" : "Expenses"
    buttonHref = pendingPaymentsCount > 0 ? "/payment-record" : "/expenses"
  } else if (role === 4) {
    headline = `Hello Collector ${firstName}!`
    summaryLine =
      unpaidCount > 0
        ? `${unpaidCount} residence${
            unpaidCount > 1 ? "s" : ""
          } with unpaid dues · ${pendingPaymentsCount} pending approval.`
        : "All assigned residences are up to date."
    buttonLabel = "Collector list"
    buttonHref = "/collector-payments"
  } else if (role === 5) {
    summaryLine =
      totalAnnouncements > 0
        ? `${totalAnnouncements} active community notice${
            totalAnnouncements === 1 ? "" : "s"
          } · Track your dues, standing, and HOA expense transparency.`
        : "Check your monthly dues history, standing, and HOA transparency."
    buttonLabel = "Payment history"
    buttonHref = "/payment-record"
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
        hour12: true,
      })
    : ""

  return (
    <Card size="sm">
      <CardContent className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
              {headline}
            </h1>
            {roleLabel ? <Badge variant="secondary">{roleLabel}</Badge> : null}
          </div>
          <p className="text-xs text-muted-foreground sm:text-sm">
            {summaryLine}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="hidden items-center gap-2 rounded-lg border bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground sm:flex">
            <CalendarDays className="size-3.5 text-primary" />
            <span>{formattedDate || "—"}</span>
            <span className="opacity-40">·</span>
            <Clock className="size-3.5 text-primary" />
            <span className="font-mono font-medium text-foreground">
              {formattedTime || "—"}
            </span>
          </div>

          <Button asChild size="sm" variant="default">
            <Link href={buttonHref} className="gap-1.5">
              {buttonLabel}
              <ArrowRight className="size-3.5" />
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
