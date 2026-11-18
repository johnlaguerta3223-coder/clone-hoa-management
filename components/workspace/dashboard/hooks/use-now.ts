"use client"

import { useEffect, useState } from "react"

/**
 * Returns the current Date, refreshed every `intervalMs`.
 * Returns `null` until mounted to avoid hydration mismatches.
 */
export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState<Date | null>(null)

  useEffect(() => {
    const update = () => setNow(new Date())
    const initial = window.setTimeout(update, 0)
    const timer = window.setInterval(update, intervalMs)
    return () => {
      window.clearTimeout(initial)
      window.clearInterval(timer)
    }
  }, [intervalMs])

  return now
}
