"use client"

import Image from "next/image"
import {
  CalendarDays,
  Clock,
  Fullscreen,
  LoaderCircle,
  LogOut,
  Menu,
  Printer,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { AnimatedThemeToggler } from "@/components/layout/animated-theme-toggler"
import type { SystemSettings } from "@/lib/system-settings"

export function TerminalHeader({
  systemName,
  collectorName,
  now,
  systemSettings,
  hasStreetFilter,
  signingOut,
  onOpenStreets,
  onToggleFullscreen,
  onSignOut,
}: {
  systemName: string
  collectorName: string
  now: Date | null
  systemSettings?: SystemSettings
  hasStreetFilter: boolean
  signingOut: boolean
  onOpenStreets: () => void
  onToggleFullscreen: () => void
  onSignOut: () => void
}) {
  return (
    <header className="sticky top-0 z-20 bg-primary px-2 pt-2 pb-2 text-primary-foreground shadow-md">
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="flex items-center gap-1 text-xs">
          <CalendarDays className="size-3" />
          {now
            ? now.toLocaleDateString("en-PH", {
                timeZone: "Asia/Manila",
                weekday: "short",
                month: "short",
                day: "numeric",
                year: "numeric",
              })
            : "—"}
        </span>
        <span className="flex items-center gap-1 text-xs">
          <Clock className="size-3" />
          {now
            ? now.toLocaleTimeString("en-PH", {
                timeZone: "Asia/Manila",
              })
            : "—"}
        </span>
        {/* <Badge
          variant="secondary"
          className="h-6 gap-1.5 bg-primary-foreground/15 px-2.5 text-primary-foreground"
        >
          <span className="size-1.5 rounded-full bg-emerald-300 shadow-[0_0_6px] shadow-emerald-300" />
          <Printer className="size-3" />
          {systemSettings?.printer_paper_width || "58mm"}
        </Badge> */}
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Button
            size="icon-sm"
            variant="ghost"
            type="button"
            className="relative shrink-0 text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground"
            aria-label="Open streets sidebar"
            title="Browse streets"
            onClick={onOpenStreets}
          >
            <Menu className="size-5" />
            {hasStreetFilter ? (
              <span className="absolute top-1 right-1 size-2 rounded-full bg-amber-300 ring-2 ring-primary" />
            ) : null}
          </Button>
          <Image
            src="/logo.svg"
            alt={`${systemName} logo`}
            width={36}
            height={36}
            className="size-9 shrink-0 rounded-full border-2 border-primary-foreground/40 bg-background"
          />
          <div className="min-w-0">
            <p className="truncate text-sm leading-tight font-bold">
              {systemName}
            </p>
            <p className="truncate text-xs opacity-85">{collectorName}</p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Button
            size="icon-sm"
            variant="ghost"
            type="button"
            className="text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground"
            aria-label="Toggle Fullscreen"
            title="Toggle Fullscreen"
            onClick={onToggleFullscreen}
          >
            <Fullscreen className="size-4" />
          </Button>
          {/* <AnimatedThemeToggler /> */}
          <Button
            size="icon-sm"
            variant="ghost"
            className="text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground"
            aria-label="Sign out"
            disabled={signingOut}
            onClick={onSignOut}
          >
            {signingOut ? (
              <LoaderCircle className="animate-spin" />
            ) : (
              <LogOut />
            )}
          </Button>
        </div>
      </div>
    </header>
  )
}
