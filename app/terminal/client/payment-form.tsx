"use client"

import {
  AlertTriangle,
  CalendarDays,
  CreditCard,
  Home,
  IdCard,
  MapPin,
  RotateCcw,
  UserRound,
  Wallet,
  X,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { SearchDropdown } from "@/components/ui/search-dropdown"
import { MonthPicker } from "@/components/terminal/month-picker"
import {
  BILLING_MONTHS,
  calculatePaymentPromo,
  formatMonthsLabel,
  type PaymentPromoBreakdown,
} from "@/lib/payment-months"
import { CollectorStatusBadge, StatusPanel } from "./status-panel"
import {
  MONTHLY_DUES_RATE,
  residenceAddress,
  type TerminalResidence,
} from "./types"

type ResidenceOption = {
  value: string
  label: string
  disabled: boolean
}

export function PaymentForm({
  residenceId,
  selectedResidence,
  residenceOptions,
  selectedStreet,
  streetCount,
  year,
  months,
  sortedMonths,
  promo,
  totalDue,
  amountReceived,
  hasReceivedInput,
  receivedValue,
  isAmountShort,
  changeAmount,
  notes,
  formError,
  currencySymbol,
  peso,
  currentMonth,
  overdueOnly,
  overdueCount,
  onToggleOverdueOnly,
  onOpenStreets,
  onClearStreet,
  onSelectResidence,
  onYearChange,
  onToggleMonth,
  onSelectManyMonths,
  onAmountReceivedChange,
  onNotesChange,
  onReset,
  onSubmit,
}: {
  residenceId: string
  selectedResidence: TerminalResidence | null
  residenceOptions: ResidenceOption[]
  selectedStreet: string
  streetCount: number
  year: string
  months: string[]
  sortedMonths: string[]
  promo: PaymentPromoBreakdown
  totalDue: number
  amountReceived: string
  hasReceivedInput: boolean
  receivedValue: number
  isAmountShort: boolean
  changeAmount: number
  notes: string
  formError: string
  currencySymbol: string
  peso: (value: number) => string
  currentMonth: string
  overdueOnly: boolean
  overdueCount: number
  onToggleOverdueOnly: () => void
  onOpenStreets: () => void
  onClearStreet: () => void
  onSelectResidence: (id: string) => void
  onYearChange: (year: string) => void
  onToggleMonth: (month: string) => void
  onSelectManyMonths: (list: string[], select: boolean) => void
  onAmountReceivedChange: (value: string) => void
  onNotesChange: (value: string) => void
  onReset: () => void
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void
}) {
  return (
    <form
      onSubmit={onSubmit}
      className="-mt-2 flex flex-1 flex-col gap-4 rounded-t-2xl bg-background px-4 pt-5 pb-28"
    >
      {/* Resident search */}
      <Field>
        {/* <div className="flex items-center justify-between gap-2">
          <FieldLabel htmlFor="terminal-residence">
            <UserRound className="size-4" />
            Resident
          </FieldLabel>
          <button
            type="button"
            onClick={onOpenStreets}
            className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary hover:bg-primary/15"
          >
            <MapPin className="size-3" />
            {selectedStreet ? selectedStreet : `Streets (${streetCount})`}
          </button>
        </div> */}

        {selectedStreet ? (
          <div className="flex items-center justify-between rounded-lg border bg-muted px-2.5 py-1.5 text-xs">
            <span className="truncate font-medium text-foreground">
              {/* Filtered street:{" "} */}
              <strong className="text-sm">{selectedStreet}</strong>
            </span>
            <button
              type="button"
              onClick={onClearStreet}
              className="ml-2 inline-flex shrink-0 items-center gap-0.5 text-[11px] font-semibold text-muted-foreground hover:text-foreground"
            >
              <X className="size-3" />
              Clear
            </button>
          </div>
        ) : null}

        <SearchDropdown
          id="terminal-residence"
          value={residenceId}
          options={residenceOptions}
          placeholder={
            overdueOnly
              ? "Search overdue resident…"
              : selectedStreet
                ? `Search resident in ${selectedStreet}…`
                : "Search resident..."
          }
          searchPlaceholder="Search residents…"
          onValueChange={onSelectResidence}
          className="[&_button]:h-12 [&_button]:text-sm"
        />

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleOverdueOnly}
            aria-pressed={overdueOnly}
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
              overdueOnly
                ? "border-red-600 bg-red-600 text-white"
                : "border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
            }`}
          >
            <AlertTriangle className="size-3" />
            Overdue only ({overdueCount})
          </button>
          <span className="text-[11px] text-muted-foreground">
            Unpaid before {currentMonth}
          </span>
        </div>
      </Field>

      {selectedResidence ? (
        <Card size="sm" className="bg-muted/40">
          <CardContent className="space-y-1.5 text-xs">
            <span className="mb-4 flex items-start justify-between gap-2 border-b pb-2">
              <span className="flex min-w-0 flex-col">
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  {selectedResidence.registration_no}
                </p>
                <p className="text-sm font-semibold text-foreground uppercase">
                  {selectedResidence.name}
                </p>
              </span>
              <CollectorStatusBadge
                status={selectedResidence.status}
                className="mt-0.5 shrink-0"
              />
            </span>

            <p className="mb-4 flex items-center gap-1.5 border-b pb-2 text-xs text-muted-foreground">
              {residenceAddress(selectedResidence) || "No address on file"}
            </p>

            {selectedResidence.overdue_months.length ? (
              <div className="mb-3 space-y-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                <p className="flex items-center gap-1.5 font-semibold">
                  <AlertTriangle className="size-3.5" />
                  Overdue: {selectedResidence.overdue_months.length}{" "}
                  {selectedResidence.overdue_months.length === 1
                    ? "month"
                    : "months"}{" "}
                  ({peso(
                    calculatePaymentPromo(
                      selectedResidence.overdue_months,
                      MONTHLY_DUES_RATE
                    ).totalDue
                  )}
                  )
                </p>
                <p className="text-[11px]">
                  {selectedResidence.previous_month_unpaid
                    ? `Previous month (${selectedResidence.previous_month}) not paid. `
                    : ""}
                  {formatMonthsLabel(selectedResidence.overdue_months)}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onSelectManyMonths(selectedResidence.overdue_months, true)
                  }
                  className="rounded-md bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-red-700"
                >
                  Select overdue months
                </button>
              </div>
            ) : null}
            <div className="flex items-center justify-between gap-1.5 pt-1">
              <span className="text-xs text-muted-foreground opacity-50">
                Paid : {selectedResidence.paid_months.length}{" "}
                {selectedResidence.paid_months.length <= 1 ? "month" : "months"}
              </span>
              {/* {selectedResidence.pending_months.length ? (
                <Badge variant="outline">
                  {selectedResidence.pending_months.length} pending
                </Badge>
              ) : null} */}
              <span className="text-xs text-muted-foreground opacity-50">
                Unpaid :{" "}
                {BILLING_MONTHS.length -
                  selectedResidence.paid_months.length -
                  selectedResidence.pending_months.length}{" "}
                {BILLING_MONTHS.length -
                  selectedResidence.paid_months.length -
                  selectedResidence.pending_months.length <=
                1
                  ? "month"
                  : "months"}
              </span>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed p-6 text-center text-xs text-muted-foreground">
          <Home className="size-8 opacity-50" />
          Search and select a resident to view unpaid months.
        </div>
      )}

      {selectedResidence ? (
        <StatusPanel
          key={selectedResidence.id}
          residence={selectedResidence}
          currentMonth={currentMonth}
        />
      ) : null}

      {/* Month / year selection */}
      <Field>
        <FieldLabel>
          <CalendarDays className="size-4" />
          Applicable Months
        </FieldLabel>
        <small className="text-[12px] opacity-50">
          Paid months can&apos;t be selected
        </small>
        {selectedResidence ? (
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { label: "1 Mo", count: 1 },
                { label: "2 Mos", count: 2 },
                { label: "Quarterly (3)", count: 3 },
                { label: "Semi-Annual (6)", count: 6 },
                { label: "Annual (12)", count: 12 },
              ] as const
            ).map((term) => {
              const yearUnpaid = BILLING_MONTHS.filter(
                (m) =>
                  m.endsWith(` ${year}`) &&
                  !selectedResidence.paid_months.includes(m) &&
                  !selectedResidence.pending_months.includes(m)
              )
              const target = yearUnpaid.slice(0, term.count)
              return (
                <Button
                  key={term.label}
                  type="button"
                  size="xs"
                  variant="outline"
                  disabled={target.length === 0}
                  onClick={() => {
                    onSelectManyMonths(months, false)
                    onSelectManyMonths(target, true)
                  }}
                >
                  {term.label}
                </Button>
              )
            })}
          </div>
        ) : null}
        <MonthPicker
          year={year}
          onYearChange={onYearChange}
          selected={months}
          disabled={!selectedResidence}
          paidMonths={selectedResidence?.paid_months ?? []}
          pendingMonths={selectedResidence?.pending_months ?? []}
          onToggle={onToggleMonth}
          onSelectMany={onSelectManyMonths}
        />
        {sortedMonths.length ? (
          <span className="mt-3 flex items-center justify-between text-xs">
            <span>
              {sortedMonths.length} month
              {sortedMonths.length > 1 ? "s" : ""} selected
            </span>
            <span>{formatMonthsLabel(sortedMonths)}</span>
          </span>
        ) : null}
        {promo.hasPromo ? (
          <div className="mt-2 flex items-center gap-2 rounded-lg border bg-muted px-3 py-2 text-xs font-medium text-muted-foreground">
            <Badge className="shrink-0 bg-emerald-600 text-white hover:bg-emerald-600">
              Promo
            </Badge>
            <span>
              1-Year Promo Applied ({promo.promoYears.join(", ")}): 12 months
              minus {promo.promoFreeMonths} months ({peso(promo.subtotal)} -{" "}
              {peso(promo.discount)} = {peso(totalDue)})
            </span>
          </div>
        ) : (
          <p className="mt-2 text-[11px] text-muted-foreground">
            Promo: Select all 12 months of the same year for 2 months free (
            {peso(12 * MONTHLY_DUES_RATE)} - {peso(2 * MONTHLY_DUES_RATE)} ={" "}
            {peso(10 * MONTHLY_DUES_RATE)}).
          </p>
        )}
      </Field>

      {/* Auto-computed Total Due (PHP 150/month) */}
      <div className="rounded-xl border bg-muted p-3.5">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Monthly Dues Rate</span>
          <span className="font-mono font-semibold text-foreground">
            {peso(MONTHLY_DUES_RATE)} / month
          </span>
        </div>
        {promo.hasPromo ? (
          <div className="mt-2 space-y-1 border-t pt-2 text-xs">
            <div className="flex items-center justify-between text-muted-foreground">
              <span>
                Subtotal ({sortedMonths.length} × {peso(MONTHLY_DUES_RATE)})
              </span>
              <span className="font-mono font-semibold text-foreground">
                {peso(promo.subtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-300">
              <span className="font-medium">
                Promo (Less {promo.promoFreeMonths} months)
              </span>
              <span className="font-mono font-semibold">
                - {peso(promo.discount)}
              </span>
            </div>
          </div>
        ) : null}
        <div className="mt-2 flex items-end justify-between">
          <span className="text-sm font-semibold text-foreground">
            Total Due
          </span>
          <span className="flex flex-col items-end font-mono text-2xl leading-5 font-black">
            <span className="text-[10px] text-muted-foreground">
              {promo.hasPromo
                ? `(${peso(promo.subtotal)} - ${peso(promo.discount)})`
                : `(${sortedMonths.length} × ${peso(MONTHLY_DUES_RATE)})`}
            </span>
            {peso(totalDue)}
          </span>
        </div>
      </div>

      {/* Amount Received (cannot be less than total due) */}
      <Field>
        <div className="flex items-center justify-between gap-2">
          <FieldLabel htmlFor="terminal-amount">
            <Wallet className="size-4" />
            Amount Received
          </FieldLabel>
          {totalDue > 0 ? (
            <button
              type="button"
              onClick={() => onAmountReceivedChange(String(totalDue))}
              className="rounded-md bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground"
            >
              Exact {peso(totalDue)}
            </button>
          ) : null}
        </div>
        <div className="relative">
          <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-lg font-semibold text-muted-foreground">
            PHP
          </span>
          <Input
            id="terminal-amount"
            type="number"
            inputMode="decimal"
            min={totalDue > 0 ? totalDue : 0}
            step="0.01"
            placeholder={totalDue > 0 ? totalDue.toFixed(2) : "0.00"}
            value={amountReceived}
            onChange={(e) => {
              const val = e.target.value
              if (val.startsWith("-")) return
              onAmountReceivedChange(val)
            }}
            disabled={!selectedResidence || totalDue <= 0}
            className="h-14 pl-8 text-right font-mono text-2xl font-bold"
          />
        </div>
        {totalDue > 0 && hasReceivedInput ? (
          isAmountShort ? (
            <p
              role="alert"
              className="mt-1 text-xs font-semibold text-destructive"
            >
              Amount received cannot be less than total due (Short by{" "}
              {peso(
                totalDue - (Number.isFinite(receivedValue) ? receivedValue : 0)
              )}
              )
            </p>
          ) : (
            <div className="mt-1 flex items-center justify-between rounded-lg bg-muted px-3 py-2 text-xs font-semibold text-muted-foreground">
              <span>Change</span>
              <span className="font-mono text-sm font-black">
                {peso(changeAmount)}
              </span>
            </div>
          )
        ) : null}
      </Field>

      <Field>
        <FieldLabel htmlFor="terminal-notes">Notes (optional)</FieldLabel>
        <Input
          id="terminal-notes"
          value={notes}
          maxLength={200}
          placeholder="e.g. Paid in cash"
          onChange={(e) => onNotesChange(e.target.value)}
          disabled={!selectedResidence}
          className="h-11"
        />
      </Field>

      {formError ? (
        <p
          role="alert"
          className="rounded-lg bg-destructive px-3.5 py-3 text-xs text-destructive-foreground"
        >
          {formError}
        </p>
      ) : null}

      {/* Sticky action bar */}
      <div
        className="fixed inset-x-0 bottom-0 z-20 border-t bg-background/95 px-4 pt-3 pb-3 backdrop-blur"
        style={{
          paddingBottom: "max(0.75rem, env(safe-area-inset-bottom, 0px))",
        }}
      >
        <div className="mb-2 flex items-end justify-between text-xs text-muted-foreground">
          <div className="flex flex-col">
            <span>
              {sortedMonths.length} month
              {sortedMonths.length === 1 ? "" : "s"}
            </span>
            {promo.hasPromo ? (
              <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                Promo: -{peso(promo.discount)}
              </span>
            ) : null}
          </div>
          <div className="flex flex-col items-end justify-end">
            {promo.hasPromo ? (
              <span className="font-mono text-[10px] text-muted-foreground">
                ({peso(promo.subtotal)} - {peso(promo.discount)})
              </span>
            ) : null}
            <span className="font-mono text-base font-bold text-foreground">
              {peso(totalDue)}
            </span>
            {totalDue > 0 && hasReceivedInput && !isAmountShort ? (
              <span className="font-mono text-xs font-semibold text-foreground">
                Chg: {peso(changeAmount)}
              </span>
            ) : null}
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon-lg"
            className="size-12 rounded-xl"
            aria-label="Clear form"
            onClick={onReset}
          >
            <RotateCcw />
          </Button>
          <Button
            type="submit"
            size="lg"
            disabled={isAmountShort}
            className="h-12 flex-1 rounded-xl text-sm font-semibold tracking-wide uppercase"
          >
            <CreditCard />
            Review &amp; Print
          </Button>
        </div>
      </div>
    </form>
  )
}
