"use client"

import { LoaderCircle, Printer, ReceiptText } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  formatMonthsLabel,
  type PaymentPromoBreakdown,
} from "@/lib/payment-months"
import {
  MONTHLY_DUES_RATE,
  residenceAddress,
  type TerminalResidence,
} from "./types"

export function ConfirmDialog({
  open,
  submitting,
  selectedResidence,
  sortedMonths,
  collectorName,
  systemName,
  now,
  notes,
  promo,
  totalDue,
  receivedValue,
  changeAmount,
  submitError,
  peso,
  onOpenChange,
  onConfirm,
}: {
  open: boolean
  submitting: boolean
  selectedResidence: TerminalResidence | null
  sortedMonths: string[]
  collectorName: string
  systemName: string
  now: Date | null
  notes: string
  promo: PaymentPromoBreakdown
  totalDue: number
  receivedValue: number
  changeAmount: number
  submitError: string
  peso: (value: number) => string
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}) {
  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!submitting) onOpenChange(next)
      }}
    >
      <SheetContent
        side="bottom"
        className="flex h-screen max-h-screen flex-col gap-0 rounded-0 p-0 print:hidden"
      >
        <SheetHeader className="shrink-0 border-b p-4 text-left">
          <SheetTitle className="flex items-center gap-2 text-base font-bold">
            <ReceiptText className="size-4 text-primary" />
            Confirm Payment
          </SheetTitle>
          <SheetDescription>
            Review all transaction details. When confirmed, this will record as{" "}
            <span className="font-semibold text-foreground">Paid</span> and
            launch direct printing.
          </SheetDescription>
        </SheetHeader>

        {selectedResidence ? (
          <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
            <div className="space-y-3 p-4 pb-6 text-sm">
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Resident</p>
                <p className="font-semibold">{selectedResidence.name}</p>
                <p className="text-xs text-muted-foreground">
                  {selectedResidence.registration_no} ·{" "}
                  {residenceAddress(selectedResidence) || "No address"}
                </p>
              </div>
              <Separator />
              <div className="space-y-1.5">
                <p className="text-xs text-muted-foreground">
                  Applicable Months ({sortedMonths.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {sortedMonths.map((m) => (
                    <Badge key={m} variant="secondary">
                      {m}
                    </Badge>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  Period: {formatMonthsLabel(sortedMonths)}
                </p>
              </div>
              <Separator />
              <div className="grid grid-cols-2 gap-2 text-xs">
                <span className="text-muted-foreground">Status</span>
                <span className="text-right">
                  <Badge className="bg-emerald-600 text-white">Paid</Badge>
                </span>
                <span className="text-muted-foreground">Collector</span>
                <span className="text-right font-medium">{collectorName}</span>
                <span className="text-muted-foreground">System</span>
                <span className="truncate text-right font-semibold text-primary">
                  {systemName}
                </span>
                <span className="text-muted-foreground">Date &amp; Time</span>
                <span className="text-right">
                  {now?.toLocaleString("en-PH", {
                    timeZone: "Asia/Manila",
                  }) ?? "—"}
                </span>
                {notes ? (
                  <>
                    <span className="text-muted-foreground">Notes</span>
                    <span className="text-right">{notes}</span>
                  </>
                ) : null}
              </div>
              <Separator />
              <div className="space-y-1.5">
                {promo.hasPromo ? (
                  <>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>
                        Subtotal ({sortedMonths.length} ×{" "}
                        {peso(MONTHLY_DUES_RATE)})
                      </span>
                      <span className="font-mono font-semibold text-foreground">
                        {peso(promo.subtotal)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-emerald-700 dark:text-emerald-300">
                      <span className="font-medium">
                        1-Year Promo ({promo.promoYears.join(", ")} · -
                        {promo.promoFreeMonths} mos.)
                      </span>
                      <span className="font-mono font-semibold">
                        -{peso(promo.discount)}
                      </span>
                    </div>
                  </>
                ) : null}
                <div className="flex items-center justify-between">
                  <span className="font-semibold">
                    {promo.hasPromo
                      ? `Total Due (${peso(promo.subtotal)} - ${peso(promo.discount)})`
                      : `Total Due (${sortedMonths.length} × ${peso(MONTHLY_DUES_RATE)})`}
                  </span>
                  <span className="font-mono text-xl font-black text-primary">
                    {peso(totalDue)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Amount Received</span>
                  <span className="font-mono text-sm font-bold text-foreground">
                    {peso(Number.isFinite(receivedValue) ? receivedValue : 0)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-emerald-700 dark:text-emerald-300">
                  <span className="font-semibold">Change</span>
                  <span className="font-mono text-sm font-black">
                    {peso(Math.max(0, changeAmount))}
                  </span>
                </div>
              </div>
              {submitError ? (
                <p
                  role="alert"
                  className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive"
                >
                  {submitError}
                </p>
              ) : null}
            </div>
          </ScrollArea>
        ) : null}

        <SheetFooter
          className="shrink-0 flex-row gap-2 border-t bg-background p-4"
          style={{
            paddingBottom: "max(1rem, env(safe-area-inset-bottom, 0px))",
          }}
        >
          <Button
            type="button"
            variant="outline"
            className="h-11 flex-1"
            disabled={submitting}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            className="h-11 flex-1"
            disabled={submitting}
            onClick={onConfirm}
          >
            {submitting ? (
              <LoaderCircle className="animate-spin" />
            ) : (
              <Printer />
            )}
            {submitting ? "Processing…" : "Confirm & Print"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
