"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Bell, CheckCheck, ExternalLink } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import type { NotificationItem } from "@/lib/notifications"

export function NotificationMenu() {
  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState<"all" | "unread">("all")
  const [items, setItems] = useState<NotificationItem[]>([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)
  const refreshing = useRef(false)
  const revision = useRef(0)
  const unread = items.filter((item) => !item.read)
  const displayedItems = filter === "unread" ? unread : items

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
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen)
        if (nextOpen) void refresh()
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon-lg"
          className="relative rounded-full"
          aria-label={`Open notifications${unread.length ? `, ${unread.length} unread` : ""}`}
        >
          <Bell className="size-4" />
          {unread.length > 0 && (
            <span
              className="absolute -top-1 -right-1 min-w-5 rounded-full bg-destructive px-1 text-center text-[10px] leading-5 font-semibold text-white"
              aria-hidden="true"
            >
              {unread.length > 99 ? "99+" : unread.length}
            </span>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-[calc(100vw-2rem)] gap-0 p-0 sm:w-96"
        onWheel={(event) => event.stopPropagation()}
      >
        <PopoverHeader className="border-b border-border/70 px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <PopoverTitle className="text-sm font-semibold">
                Notifications
              </PopoverTitle>
              <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
                {unread.length} unread
              </Badge>
            </div>
            <Button
              variant="ghost"
              size="xs"
              className="h-7 gap-1 text-xs"
              disabled={!unread.length || saving}
              onClick={() => void markRead(unread.map((item) => item.id))}
            >
              <CheckCheck className="size-3.5" />
              {saving ? "Saving…" : "Mark all read"}
            </Button>
          </div>
          <PopoverDescription className="text-[11px]">
            Latest updates and alerts for your access role.
          </PopoverDescription>

          <div className="mt-2 flex items-center gap-1">
            <Button
              type="button"
              size="xs"
              variant={filter === "all" ? "default" : "ghost"}
              className="h-6 px-2.5 text-[11px]"
              onClick={() => setFilter("all")}
            >
              All ({items.length})
            </Button>
            <Button
              type="button"
              size="xs"
              variant={filter === "unread" ? "default" : "ghost"}
              className="h-6 px-2.5 text-[11px]"
              onClick={() => setFilter("unread")}
            >
              Unread ({unread.length})
            </Button>
          </div>
        </PopoverHeader>

        {error && (
          <div
            className="flex items-center justify-between gap-2 border-b border-destructive/20 bg-destructive/10 px-4 py-2.5"
            role="alert"
          >
            <p className="text-xs text-destructive">{error}</p>
            <Button variant="outline" size="xs" onClick={() => void refresh()}>
              Retry
            </Button>
          </div>
        )}

        <ScrollArea className="min-h-0 h-120">
          <div className="p-3">
            {!loaded && !error ? (
              <div
                className="space-y-2.5"
                role="status"
                aria-label="Loading notifications"
              >
                {[1, 2, 3].map((i) => (
                  <div key={i} className="space-y-2 rounded-lg border p-3">
                    <Skeleton className="h-3.5 w-32" />
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-2.5 w-24" />
                  </div>
                ))}
              </div>
            ) : loaded && !displayedItems.length ? (
              <div className="flex flex-col items-center gap-2 py-10 text-center">
                <Bell className="size-8 text-muted-foreground/60" />
                <p className="text-xs font-medium text-muted-foreground">
                  {filter === "unread"
                    ? "You're all caught up! No unread notifications."
                    : "No notifications yet"}
                </p>
              </div>
            ) : (
              <ul className="space-y-2">
                {displayedItems.map((item) => (
                  <li
                    key={item.id}
                    className={`rounded-lg border p-3 transition-colors ${
                      item.read
                        ? "border-border/70 bg-background hover:bg-muted/30"
                        : "border-primary/30 bg-primary/5 hover:bg-primary/10"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-foreground">
                        {item.title}
                      </p>
                      {!item.read && (
                        <span className="mt-1 size-2 shrink-0 rounded-full bg-primary">
                          <span className="sr-only">Unread</span>
                        </span>
                      )}
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                      {item.message}
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <time
                        dateTime={new Date(item.createdAt).toISOString()}
                        className="text-[10px] text-muted-foreground"
                      >
                        {new Date(item.createdAt).toLocaleString("en-PH", {
                          timeZone: "Asia/Manila",
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </time>
                      <div className="flex items-center gap-2">
                        {!item.read && (
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => void markRead([item.id])}
                            className="text-[11px] font-medium text-muted-foreground hover:text-foreground disabled:opacity-50"
                          >
                            Mark read
                          </button>
                        )}
                        <Link
                          href={item.href}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                          onClick={() => {
                            if (!item.read) void markRead([item.id])
                            setOpen(false)
                          }}
                        >
                          View
                          <ExternalLink className="size-3" />
                        </Link>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  )
}
