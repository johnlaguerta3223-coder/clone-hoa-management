"use client"

import { useEffect, useState } from "react"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Skeleton } from "@/components/ui/skeleton"
import { NotificationMenu } from "./notification-menu"
import { ProfileMenu } from "./profile-menu"
import { AnimatedThemeToggler } from "@/components/layout/animated-theme-toggler"

export function AppNavbar({
  name,
  email,
  roleLabel,
}: {
  name: string
  email: string
  roleLabel: string
}) {
  const [now, setNow] = useState<Date | null>(null)
  const [timeUnavailable, setTimeUnavailable] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    let clock: { timestamp: number; receivedAt: number } | null = null
    let syncing = false

    const tick = () => {
      if (clock) {
        setNow(new Date(clock.timestamp + performance.now() - clock.receivedAt))
      }
    }

    const sync = async () => {
      if (syncing) return
      syncing = true
      try {
        const response = await fetch("/api/time", {
          cache: "no-store",
          signal: controller.signal,
        })
        if (!response.ok) throw new Error("Unable to load server time")
        const data = await response.json()
        if (
          typeof data.timestamp !== "number" ||
          !Number.isFinite(data.timestamp)
        ) {
          throw new Error("Invalid server time")
        }
        if (controller.signal.aborted) return
        clock = { timestamp: data.timestamp, receivedAt: performance.now() }
        setTimeUnavailable(false)
        tick()
      } catch {
        if (!controller.signal.aborted && !clock) setTimeUnavailable(true)
      } finally {
        syncing = false
      }
    }

    void sync()
    const timer = window.setInterval(tick, 1000)
    const syncTimer = window.setInterval(() => void sync(), 60_000)
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") void sync()
    }
    document.addEventListener("visibilitychange", onVisibilityChange)
    return () => {
      controller.abort()
      window.clearInterval(timer)
      window.clearInterval(syncTimer)
      document.removeEventListener("visibilitychange", onVisibilityChange)
    }
  }, [])
  return (
    <header className="gap-23shadow-sm flex shrink-0 flex-wrap items-center bg-background px-4 py-3">
      <SidebarTrigger className="-ml-1" />
      <span className="mr-auto text-xs"></span>

      <div className="mr-6 flex items-center gap-3">
        <AnimatedThemeToggler />
        <NotificationMenu />
      </div>
      {/* <time
        dateTime={now?.toISOString()}
        className="order-last w-full text-xs text-muted-foreground tabular-nums sm:order-none sm:mr-3 sm:w-auto sm:text-right"
      >
        {now ? (
          <>
            {now.toLocaleDateString("en-PH", {
              timeZone: "Asia/Manila",
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
            <span className="ml-2 sm:ml-0 sm:block">
              {now.toLocaleTimeString("en-PH", { timeZone: "Asia/Manila" })} PHT
            </span>
          </>
        ) : timeUnavailable ? (
          "Server time unavailable"
        ) : (
          <Skeleton className="inline-block h-7 w-40 align-middle" />
        )}
      </time> */}
      <ProfileMenu name={name} email={email} roleLabel={roleLabel} />
    </header>
  )
}
