"use client"

import { useEffect, useState } from "react"
import type { SchoolCatalog } from "@/lib/workspace"
import { requestJson } from "@/services/api-client"

export function useSchoolCatalog() {
  const [options, setOptions] = useState<{
    managed: boolean
    catalog: SchoolCatalog
  } | null>(null)
  const [error, setError] = useState("")
  useEffect(() => {
    const controller = new AbortController()
    requestJson<{ managed: boolean; catalog: SchoolCatalog }>(
      "/api/school-options",
      { method: "GET", signal: controller.signal },
      "Unable to load school choices."
    )
      .then(setOptions)
      .catch((e) => {
        if (!controller.signal.aborted)
          setError(
            e instanceof Error ? e.message : "Unable to load school choices."
          )
      })
    return () => controller.abort()
  }, [])
  return { options, error }
}
