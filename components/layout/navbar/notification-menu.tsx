"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Bell } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetClose,
} from "@/components/ui/sheet"
import type { NotificationItem } from "@/lib/notifications"

export function NotificationMenu() {
  const [items, setItems] = useState<NotificationItem[]>([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)
  const refreshing = useRef(false)
  const revision = useRef(0)
  const unread = items.filter((item) => !item.read)

  const refresh = useCallback(async (signal?: AbortSignal) => {
    if (refreshing.current) return
    refreshing.current = true
    const currentRevision = revision.current
    try {
      const response = await fetch("/api/notifications", {
        cache: "no-store",
        signal,
      })
      if (response.status === 401) setItems([])
      if (!response.ok)
        throw new Error(
          response.status === 401
            ? "Please sign in again."
            : "Unable to load notifications. Please try again."
        )
      const data = await response.json()
      if (!signal?.aborted && currentRevision === revision.current) {
        setItems(data.notifications)
        setError("")
        setLoaded(true)
      }
    } catch (error) {
      if (!signal?.aborted)
        setError(
          error instanceof Error
            ? error.message
            : "Unable to load notifications."
        )
    } finally {
      refreshing.current = false
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const update = () => {
      if (document.visibilityState === "visible")
        void refresh(controller.signal)
    }
    // Defer the first request so Strict Mode cleanup cancels its initial setup.
    const initial = window.setTimeout(update, 0)
    const timer = window.setInterval(update, 30_000)
    document.addEventListener("visibilitychange", update)
    return () => {
      controller.abort()
      window.clearTimeout(initial)
      window.clearInterval(timer)
      document.removeEventListener("visibilitychange", update)
    }
  }, [refresh])

  const markRead = async (ids: string[]) => {
    if (!ids.length || saving) return
    setSaving(true)
    revision.current++
    try {
      const response = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      })
      if (!response.ok)
        throw new Error("Unable to save read status. Please try again.")
      const readIds = new Set(ids)
      setItems((current) =>
        current.map((item) =>
          readIds.has(item.id) ? { ...item, read: true } : item
        )
      )
      setError("")
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to save read status."
      )
    } finally {
      revision.current++
      setSaving(false)
    }
  }

  return (
    <Sheet
      onOpenChange={(open) => {
        if (open) void refresh()
      }}
    >
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon-lg"
          className="relative rounded-full"
          aria-label={`Open notifications${unread.length ? `, ${unread.length} unread` : ""}`}
        >
          <Bell />
          {unread.length > 0 && (
            <span
              className="absolute -top-1 -right-1 min-w-5 rounded-full bg-destructive px-1 text-[10px] leading-5 font-semibold text-white"
              aria-hidden="true"
            >
              {unread.length > 99 ? "99+" : unread.length}
            </span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="max-w-[500px]">
        <SheetHeader>
          <SheetTitle>Notifications</SheetTitle>
          <SheetDescription>
            Your latest 100 notifications for your access role.
          </SheetDescription>
        </SheetHeader>
        <div className="flex items-center justify-between gap-2 px-6 pb-3">
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {unread.length} unread
          </p>
          <Button
            variant="ghost"
            size="sm"
            disabled={!unread.length || saving}
            onClick={() => void markRead(unread.map((item) => item.id))}
          >
            {saving ? "Saving…" : "Mark all as read"}
          </Button>
        </div>
        {error && (
          <div className="px-6 pb-3" role="alert">
            <p className="text-sm text-destructive">{error}</p>
            <Button variant="outline" size="sm" onClick={() => void refresh()}>
              Retry
            </Button>
          </div>
        )}
        <ScrollArea className="min-h-0 flex-1 px-6 pb-6">
          {!loaded && !error ? (
            <p className="text-sm text-muted-foreground">
              Loading notifications…
            </p>
          ) : loaded && !items.length ? (
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <Bell className="size-10 text-muted-foreground" />
              <p className="text-sm font-medium">No notifications yet</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {items.map((item) => (
                <li
                  key={item.id}
                  className={`rounded-lg border p-4 ${item.read ? "" : "border-primary/30 bg-primary/5"}`}
                >
                  <div className="flex items-start gap-2">
                    <p className="flex-1 text-sm font-semibold">{item.title}</p>
                    {!item.read && (
                      <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary">
                        <span className="sr-only">Unread</span>
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {item.message}
                  </p>
                  <time
                    dateTime={new Date(item.createdAt).toISOString()}
                    className="mt-2 block text-xs text-muted-foreground"
                  >
                    {new Date(item.createdAt).toLocaleString("en-PH", {
                      timeZone: "Asia/Manila",
                      dateStyle: "long",
                      timeStyle: "short",
                    })}{" "}
                    PHT
                  </time>
                  <div className="mt-2 flex items-center gap-3">
                    <SheetClose asChild>
                      <Link
                        href={item.href}
                        className="text-xs font-medium text-primary underline underline-offset-4"
                        onClick={() => {
                          if (!item.read) void markRead([item.id])
                        }}
                      >
                        View
                      </Link>
                    </SheetClose>
                    {!item.read && (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={saving}
                        onClick={() => void markRead([item.id])}
                      >
                        Mark as read
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </ScrollArea>
      </SheetContent>
    </Sheet>
  )
}
