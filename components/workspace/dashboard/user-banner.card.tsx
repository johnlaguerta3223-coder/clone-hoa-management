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
  let summaryLine = "Welcome to the UHVHAI Homeowners Association Management System."
  let buttonLabel = "Financial Reports"
  let buttonHref = "/reports"

  if (role === 1) {
    summaryLine =
      pendingPaymentsCount > 0
        ? `Executive Oversight · ${pendingPaymentsCount} pending payment${
            pendingPaymentsCount > 1 ? "s" : ""
          } awaiting verification · Full access across households, finances, and reports.`
        : "Executive Oversight · All households, monthly dues, operating expenses, and consolidated financial reports are up to date."
    buttonLabel = "Financial Reports"
    buttonHref = "/reports"
  } else if (role === 2) {
    summaryLine =
      `Records & Masterlist Administration · ${totalAnnouncements} active HOA announcement${
        totalAnnouncements === 1 ? "" : "s"
      } · Maintain clean household data, AI duplicate checks, and 1-per-household accounts.`
    buttonLabel = "Manage Households"
    buttonHref = "/residence"
  } else if (role === 3) {
    summaryLine =
      pendingPaymentsCount > 0
        ? `Treasury & Collections · ${pendingPaymentsCount} payment submission${
            pendingPaymentsCount > 1 ? "s" : ""
          } waiting for your verification · Manage dues, QR Ph, expenses, and financial reports.`
        : "Treasury & Collections · Monitor monthly dues collection, operating expenses, and consolidated financial summaries."
    buttonLabel = pendingPaymentsCount > 0 ? "Verify Payments" : "Financial Reports"
    buttonHref = pendingPaymentsCount > 0 ? "/payment-record" : "/reports"
  } else if (role === 4) {
    headline = `Hello Collector ${firstName}!`
    summaryLine =
      unpaidCount > 0
        ? `${unpaidCount} household${
            unpaidCount > 1 ? "s" : ""
          } with unpaid dues · ${pendingPaymentsCount} pending Treasurer verification.`
        : "All assigned households are up to date."
    buttonLabel = "Record Payments"
    buttonHref = "/collector-payments"
  } else if (role === 5) {
    summaryLine =
      "Check your monthly dues balance, upload proof of payment, download E-Receipts, and view HOA expense transparency."
    buttonLabel = "My Payments & Dues"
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
