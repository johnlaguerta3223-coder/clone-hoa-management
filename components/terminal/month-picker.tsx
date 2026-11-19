"use client"

import { Check, CheckCircle2, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { BILLING_MONTHS, BILLING_YEARS, MONTH_NAMES } from "@/lib/payment-months"
import { cn } from "@/lib/utils"

export function MonthPicker({
  year,
  onYearChange,
  selected,
  onToggle,
  onSelectMany,
  paidMonths,
  pendingMonths,
  disabled,
}: {
  year: string
  onYearChange: (year: string) => void
  selected: string[]
  onToggle: (month: string) => void
  onSelectMany: (months: string[], select: boolean) => void
  paidMonths: string[]
  pendingMonths: string[]
  disabled?: boolean
}) {
  const paid = new Set(paidMonths)
  const pending = new Set(pendingMonths)
  const selectedSet = new Set(selected)

  const yearMonths = MONTH_NAMES.map((m) => `${m} ${year}`).filter((label) =>
    BILLING_MONTHS.includes(label)
  )
  const unpaidInYear = yearMonths.filter((m) => !paid.has(m) && !pending.has(m))
  const allUnpaidSelected =
    unpaidInYear.length > 0 && unpaidInYear.every((m) => selectedSet.has(m))

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-1 rounded-lg bg-muted p-1">
          {BILLING_YEARS.map((y) => (
            <Button
              key={y}
              type="button"
              size="sm"
              variant={y === year ? "default" : "ghost"}
              className="px-3"
              disabled={disabled}
              onClick={() => onYearChange(y)}
            >
              {y}
            </Button>
          ))}
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={disabled || unpaidInYear.length === 0}
          onClick={() => onSelectMany(unpaidInYear, !allUnpaidSelected)}
        >
          {allUnpaidSelected ? "Clear" : "All unpaid"}
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {yearMonths.map((label) => {
          const isPaid = paid.has(label)
          const isPending = pending.has(label)
          const isSelected = selectedSet.has(label)
          const locked = isPaid || isPending
          const short = label.split(" ")[0].slice(0, 3)

          return (
            <Button
              key={label}
              type="button"
              variant={isSelected ? "default" : "outline"}
              disabled={disabled || locked}
              aria-pressed={isSelected}
              aria-label={`${label}${isPaid ? " (paid)" : isPending ? " (pending)" : ""}`}
              onClick={() => onToggle(label)}
              className={cn(
                "relative h-14 flex-col gap-0.5 rounded-xl text-sm font-semibold",
                isPaid &&
                  "border-primary/30 bg-primary/10 text-primary disabled:opacity-100",
                isPending &&
                  "border-amber-300 bg-amber-50 text-amber-700 disabled:opacity-100 dark:bg-amber-950/40 dark:text-amber-300"
              )}
            >
              {short}
              {isPaid ? (
                <span className="flex items-center gap-0.5 text-[10px] font-medium">
                  <CheckCircle2 className="size-3" /> Paid
                </span>
              ) : isPending ? (
                <span className="flex items-center gap-0.5 text-[10px] font-medium">
                  <Clock className="size-3" /> Pending
                </span>
              ) : isSelected ? (
                <span className="flex items-center gap-0.5 text-[10px] font-medium">
                  <Check className="size-3" /> Selected
                </span>
              ) : (
                <span className="text-[10px] font-normal text-muted-foreground">
                  Unpaid
                </span>
              )}
            </Button>
          )
        })}
      </div>

      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
        <Badge variant="outline">Unpaid</Badge>
        <Badge>Selected</Badge>
        <Badge variant="secondary" className="bg-primary/10 text-primary">
          Paid
        </Badge>
        <span>· Paid months can&apos;t be selected</span>
      </div>
    </div>
  )
}
