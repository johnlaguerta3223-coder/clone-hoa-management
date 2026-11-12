"use client"
import { Check } from "lucide-react"
import { cn } from "@/lib/utils"
export function RegistrationStepper({
  step,
  onStepChange,
  labels,
  busy = false,
}: {
  labels: readonly string[]
  busy?: boolean
  step: number
  onStepChange: (step: number) => void
}) {
  return (
    <ol className="mt-5 grid grid-cols-5" aria-label="Form progress">
      {labels.map((label, index) => {
        const number = index + 1
        const complete = number < step
        const active = number === step
        return (
          <li
            key={label}
            className="relative flex flex-col items-center gap-1.5 text-center"
          >
            {index > 0 && (
              <span
                className={cn(
                  "absolute top-3.5 right-1/2 h-px w-full -translate-y-1/2",
                  number <= step ? "bg-primary" : "bg-border"
                )}
                aria-hidden="true"
              />
            )}
            <button
              type="button"
              onClick={() => number < step && onStepChange(number)}
              disabled={busy || number >= step}
              aria-label={label}
              aria-current={active ? "step" : undefined}
              className={cn(
                "relative z-10 grid size-7 place-items-center rounded-full border text-xs font-medium transition-colors",
                complete || active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-muted-foreground"
              )}
            >
              {complete ? (
                <Check className="size-3.5" aria-hidden="true" />
              ) : (
                number
              )}
            </button>
            <span
              className={cn(
                "hidden text-[0.6875rem] sm:block",
                active ? "font-medium text-foreground" : "text-muted-foreground"
              )}
            >
              {label}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
