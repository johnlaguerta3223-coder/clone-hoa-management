"use client"

import { MapPin } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { COLLECTOR_STATUS_BADGE_CLASS } from "@/lib/collector-status"
import { BILLING_MONTHS } from "@/lib/payment-months"
import type { StreetSummary, TerminalResidence } from "./types"

export function StreetsSidebar({
  open,
  onOpenChange,
  collectorName,
  designatedStreets,
  otherStreets,
  designatedFilterValue,
  totalResidences,
  selectedStreet,
  onSelectStreet,
  residencesByStreet,
  selectedResidenceId,
  onSelectResidence,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  collectorName: string
  designatedStreets: StreetSummary[]
  otherStreets: StreetSummary[]
  designatedFilterValue: string
  totalResidences: number
  selectedStreet: string
  onSelectStreet: (street: string) => void
  residencesByStreet: [string, TerminalResidence[]][]
  selectedResidenceId: string
  onSelectResidence: (id: string) => void
}) {
  const designatedTotal = designatedStreets.reduce((sum, s) => sum + s.total, 0)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="left"
        className="flex h-full w-[86vw] max-w-sm flex-col gap-0 p-0 print:hidden"
      >
        <SheetHeader className="shrink-0 border-b px-4 py-4">
          <SheetTitle className="flex items-center gap-2 text-xs font-semibold">
            UHVHAI TRANSACTION TERMINAL
          </SheetTitle>
          <SheetDescription className="text-[11px]">
            Collector: <span className="font-semibold text-foreground">{collectorName}</span>
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="min-h-0 flex-1">
          <div className="space-y-4 p-4 pb-8">
            {/* Search All Override (For Covering Absent Collectors) */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                Quick Scope
              </p>
              <button
                type="button"
                onClick={() => onSelectStreet("")}
                className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                  selectedStreet === ""
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-muted/40 text-foreground hover:bg-muted"
                }`}
              >
                <span>All Streets (Search All)</span>
                <span className="text-[10px] opacity-85">{totalResidences}</span>
              </button>

              {designatedStreets.length > 0 ? (
                <button
                  type="button"
                  onClick={() => onSelectStreet(designatedFilterValue)}
                  className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                    selectedStreet === designatedFilterValue
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-emerald-300 bg-emerald-50/70 text-emerald-950 hover:bg-emerald-100/70 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200"
                  }`}
                >
                  <span>My Designated Streets ({designatedStreets.length})</span>
                  <span className="text-[10px] opacity-85">{designatedTotal}</span>
                </button>
              ) : null}
            </div>

            {/* Designated Streets for This Collector */}
            {designatedStreets.length > 0 ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-bold tracking-wider text-emerald-700 uppercase dark:text-emerald-400">
                    My Designated Streets
                  </p>
                  <Badge
                    variant="secondary"
                    className="bg-emerald-100 text-[10px] text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                  >
                    Assigned
                  </Badge>
                </div>
                <div className="space-y-1.5">
                  {designatedStreets.map((st) => {
                    const active = selectedStreet === st.name
                    return (
                      <button
                        key={st.name}
                        type="button"
                        onClick={() => onSelectStreet(st.name)}
                        className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-emerald-200/80 bg-background text-foreground hover:bg-emerald-50/60 dark:border-emerald-900/60 dark:hover:bg-emerald-950/30"
                        }`}
                      >
                        <span className="flex items-center gap-1.5 truncate pr-2 font-semibold">
                          <MapPin className="size-3.5 shrink-0 opacity-80" />
                          {st.name}
                        </span>
                        <span className="shrink-0 text-[10px] opacity-80">
                          {st.unpaid > 0
                            ? `${st.unpaid} unpaid`
                            : `${st.total} HH`}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            ) : null}

            {/* Other Streets (Backup / Cover when teammate is absent) */}
            {otherStreets.length > 0 ? (
              <div className="space-y-2">
                <p className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                  {designatedStreets.length > 0
                    ? "Other Streets (Backup / Cover)"
                    : "Streets"}
                </p>
                <div className="space-y-1.5">
                  {otherStreets.map((st) => {
                    const active = selectedStreet === st.name
                    return (
                      <button
                        key={st.name}
                        type="button"
                        onClick={() => onSelectStreet(st.name)}
                        className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors ${
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : "bg-background text-foreground hover:bg-muted/60"
                        }`}
                      >
                        <span className="truncate pr-2 font-medium">
                          {st.name}
                        </span>
                        <span className="shrink-0 text-[10px] opacity-75">
                          {st.unpaid > 0
                            ? `${st.unpaid} unpaid`
                            : `${st.total} HH`}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            ) : null}

            <Separator />

            {/* Residents Sorted Per Street */}
            <div className="space-y-3">
              <p className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                Residents Sorted Per Street
              </p>

              {residencesByStreet.map(([streetName, list]) => (
                <div key={streetName} className="space-y-1.5">
                  <div className="sticky top-0 flex items-center justify-between rounded-lg bg-muted/90 px-2.5 py-1.5 text-[11px] font-bold text-foreground backdrop-blur">
                    <span className="flex items-center gap-1.5 truncate">
                      <MapPin className="size-3 shrink-0 text-primary" />
                      {streetName}
                    </span>
                  </div>

                  <div className="space-y-1.5 pl-1">
                    {list.map((res) => {
                      const unpaidCount =
                        BILLING_MONTHS.length -
                        res.paid_months.length -
                        res.pending_months.length
                      const isFullyPaid = unpaidCount <= 0
                      const isSelected = selectedResidenceId === res.id
                      const location = [
                        res.house_number ? `#${res.house_number}` : "",
                        res.blk ? `Blk ${res.blk}` : "",
                        res.lot ? `Lot ${res.lot}` : "",
                      ]
                        .filter(Boolean)
                        .join(" · ")

                      return (
                        <button
                          key={res.id}
                          type="button"
                          disabled={isFullyPaid}
                          onClick={() => onSelectResidence(res.id)}
                          className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors ${
                            isSelected
                              ? "border-primary bg-primary/10"
                              : isFullyPaid
                                ? "cursor-not-allowed bg-muted/30 opacity-60"
                                : "bg-background hover:bg-muted/50"
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-foreground">
                              {res.name}
                            </p>
                            {res.status_is_manual ||
                            res.overdue_months.length ? (
                              <p className="truncate text-[10px] text-muted-foreground">
                                {res.status}
                                {res.overdue_months.length
                                  ? ` · ${res.overdue_months.length} overdue`
                                  : ""}
                              </p>
                            ) : null}
                            {/* <p className="truncate text-[10px] text-muted-foreground">
                              {res.registration_no}
                              {location ? ` · ${location}` : ""}
                            </p> */}
                          </div>
                          <Badge
                            variant="outline"
                            className={`shrink-0 text-[10px] ${
                              isFullyPaid
                                ? ""
                                : COLLECTOR_STATUS_BADGE_CLASS[res.status]
                            }`}
                          >
                            {isFullyPaid
                              ? "Paid"
                              : res.overdue_months.length
                                ? "Overdue"
                                : `${unpaidCount} unpaid`}
                          </Badge>
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  )
}
