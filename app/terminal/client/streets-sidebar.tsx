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
  availableStreets,
  totalResidences,
  selectedStreet,
  onSelectStreet,
  residencesByStreet,
  selectedResidenceId,
  onSelectResidence,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  availableStreets: StreetSummary[]
  totalResidences: number
  selectedStreet: string
  onSelectStreet: (street: string) => void
  residencesByStreet: [string, TerminalResidence[]][]
  selectedResidenceId: string
  onSelectResidence: (id: string) => void
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="left"
        className="flex h-full w-[86vw] max-w-sm flex-col gap-0 p-0 print:hidden"
      >
        <SheetHeader className="shrink-0 border-b px-4 py-4">
          <SheetTitle className="flex items-center gap-2 text-xs font-semibold">
            UHVHAI MANAGEMENT SYSTEM
          </SheetTitle>
          {/* <SheetDescription className="text-xs">
            Browse all available streets and select residents sorted per street.
          </SheetDescription> */}
        </SheetHeader>

        <ScrollArea className="min-h-0 flex-1">
          <div className="space-y-4 p-4 pb-8">
            {/* All Available Streets */}
            <div className="space-y-2">
              <p className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                Streets
              </p>
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => onSelectStreet("")}
                  className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                    selectedStreet === ""
                      ? "border-primary bg-primary text-primary-foreground"
                      : "bg-muted/40 text-foreground hover:bg-muted"
                  }`}
                >
                  <span>All Streets</span>
                </button>

                {availableStreets.map((st) => {
                  const active = selectedStreet === st.name
                  return (
                    <button
                      key={st.name}
                      type="button"
                      onClick={() => onSelectStreet(st.name)}
                      className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : "bg-background text-foreground hover:bg-muted/60"
                      }`}
                    >
                      <span className="truncate pr-2 font-semibold">
                        {st.name}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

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
