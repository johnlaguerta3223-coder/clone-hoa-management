"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { CheckCircle2, ClipboardList, Loader2, Send } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  COLLECTOR_STATUSES,
  COLLECTOR_STATUS_BADGE_CLASS,
  collectorStatusDescription,
  type CollectorStatus,
} from "@/lib/collector-status"
import { formatFullDate } from "@/lib/date-format"
import { cn } from "@/lib/utils"
import { requestJson } from "@/services/api-client"
import type { TerminalResidence } from "./types"

export function CollectorStatusBadge({
  status,
  className,
}: {
  status: CollectorStatus
  className?: string
}) {
  return (
    <Badge
      variant="outline"
      className={cn(COLLECTOR_STATUS_BADGE_CLASS[status], className)}
    >
      {status}
    </Badge>
  )
}

/** Lets the collector set the visit status + notes; sent to Admin and Root. */
export function StatusPanel({
  residence,
  currentMonth,
}: {
  residence: TerminalResidence
  currentMonth: string
}) {
  const router = useRouter()
  const [status, setStatus] = useState<CollectorStatus>(residence.status)
  const [notes, setNotes] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [saved, setSaved] = useState(false)

  const last = residence.collector_status

  async function handleSave(
    overrideStatus?: CollectorStatus,
    overrideNotes?: string
  ) {
    if (saving) return
    const nextStatus = overrideStatus ?? status
    const nextNotes = overrideNotes ?? notes
    setSaving(true)
    setError("")
    setSaved(false)
    try {
      await requestJson<{ success: boolean }>(
        "/api/terminal/status",
        {
          method: "POST",
          body: JSON.stringify({
            residence_id: residence.id,
            status: nextStatus,
            notes: nextNotes,
          }),
        },
        "Unable to update status."
      )
      setStatus(nextStatus)
      setSaved(true)
      setNotes("")
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update status.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-3 rounded-xl border bg-muted/30 p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <ClipboardList className="size-4" />
            Residence Status
          </p>
          <p className="text-[11px] text-muted-foreground">
            {currentMonth}
            {residence.status_is_manual ? "" : " · auto"}
          </p>
        </div>
        <CollectorStatusBadge status={residence.status} className="shrink-0" />
      </div>

      {last ? (
        <div className="rounded-lg border bg-background px-3 py-2 text-[11px]">
          <p className="font-medium text-foreground">
            Last update: {last.status}
            {last.month && last.month !== currentMonth ? ` (${last.month})` : ""}
          </p>
          {last.notes ? (
            <p className="mt-0.5 text-muted-foreground">“{last.notes}”</p>
          ) : null}
          <p className="mt-0.5 text-muted-foreground opacity-70">
            {last.updated_by_name}
            {last.updated_at ? ` · ${formatFullDate(last.updated_at, true)}` : ""}
          </p>
        </div>
      ) : null}

      <Field>
        <FieldLabel htmlFor="terminal-status">Set status</FieldLabel>
        <Select
          value={status}
          onValueChange={(value) => {
            setStatus(value as CollectorStatus)
            setSaved(false)
          }}
        >
          <SelectTrigger id="terminal-status" className="h-11 w-full text-sm">
            <SelectValue placeholder="Select status">{status}</SelectValue>
          </SelectTrigger>
          <SelectContent position="popper" className="max-h-80">
            {COLLECTOR_STATUSES.map((item) => (
              <SelectItem key={item.value} value={item.value} className="py-2">
                <span className="flex flex-col items-start gap-0">
                  <span className="text-xs font-semibold">{item.value}</span>
                  <span className="text-[10px] text-muted-foreground">
                    {item.description}
                  </span>
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-[11px] text-muted-foreground">
          {collectorStatusDescription(status)}
        </p>
      </Field>

      <Field>
        <FieldLabel htmlFor="terminal-status-notes">
          Residence notes (optional)
        </FieldLabel>
        <textarea
          id="terminal-status-notes"
          value={notes}
          maxLength={300}
          rows={2}
          placeholder="e.g. Will pay on the 30th, come back after 5 PM"
          onChange={(e) => {
            setNotes(e.target.value)
            setSaved(false)
          }}
          className="w-full resize-none rounded-md border border-input bg-input/20 px-2.5 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 dark:bg-input/30"
        />
      </Field>

      {error ? (
        <p role="alert" className="text-xs font-semibold text-destructive">
          {error}
        </p>
      ) : null}
      {saved ? (
        <p className="flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="size-3.5" />
          Status sent to Admin and Root.
        </p>
      ) : null}

      <div className="grid gap-2 sm:grid-cols-2">
        <Button
          type="button"
          variant="secondary"
          className="h-11 w-full rounded-xl text-xs font-semibold"
          disabled={saving}
          onClick={() =>
            handleSave("For Follow-up", "Unavailable — Revisit Next Sunday")
          }
        >
          Unavailable — Revisit Next Sunday
        </Button>

        <Button
          type="button"
          variant="outline"
          className="h-11 w-full rounded-xl text-xs font-semibold uppercase"
          disabled={saving}
          onClick={() => handleSave()}
        >
          {saving ? <Loader2 className="animate-spin" /> : <Send />}
          Save status
        </Button>
      </div>
    </div>
  )
}
