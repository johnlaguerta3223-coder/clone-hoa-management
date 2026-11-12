"use client"

import { Button } from "@/components/ui/button"

export default function DashboardError({ reset }: { reset: () => void }) {
  return (
    <div className="grid gap-4 p-6">
      <h1 className="text-xl font-semibold">Unable to load this page</h1>
      <p className="text-sm text-muted-foreground">
        Please retry. If the issue continues, contact your system administrator.
      </p>
      <Button className="w-fit" onClick={reset}>
        Try again
      </Button>
    </div>
  )
}
