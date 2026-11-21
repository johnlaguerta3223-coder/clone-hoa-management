"use client"

import { useEffect, useMemo, useState } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  Fullscreen,
  Home,
  IdCard,
  LoaderCircle,
  LogOut,
  MapPin,
  Menu,
  Monitor,
  Printer,
  ReceiptText,
  RotateCcw,
  Smartphone,
  UserRound,
  Wallet,
  X,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { SearchDropdown } from "@/components/ui/search-dropdown"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { MonthPicker } from "@/components/terminal/month-picker"
import { PrinterAnimation } from "@/components/terminal/printer-animation"
import {
  TerminalReceipt,
  type TerminalReceiptData,
} from "@/components/terminal/terminal-receipt"
import { useNow } from "@/components/workspace/dashboard/hooks/use-now"
import { AnimatedThemeToggler } from "@/components/layout/animated-theme-toggler"
import {
  BILLING_MONTHS,
  BILLING_YEARS,
  formatMonthsLabel,
  sortMonths,
} from "@/lib/payment-months"
import type { SystemSettings } from "@/lib/system-settings"
import { directPrintTerminal } from "@/lib/thermal-direct-print"
import { requestJson } from "@/services/api-client"
import { signOutStudent } from "@/services/auth-service"

export type TerminalResidence = {
  id: string
  registration_no: string
  name: string
  street: string
  house_number: string
  blk: string
  lot: string
  subdivision: string
  barangay: string
  active: boolean
  paid_months: string[]
  pending_months: string[]
}

const MONTHLY_DUES_RATE = 150

function normalizeStreet(street?: string) {
  return (street ?? "").trim() || "Unassigned Street"
}

function residenceAddress(res: TerminalResidence) {
  return [
    res.house_number ? `#${res.house_number}` : "",
    res.street,
    res.blk ? `Blk ${res.blk}` : "",
    res.lot ? `Lot ${res.lot}` : "",
  ]
    .filter(Boolean)
    .join(", ")
}

const currentBillingYear = () => {
  try {
    const year = new Date().toLocaleDateString("en-US", {
      timeZone: "Asia/Manila",
      year: "numeric",
    })
    return BILLING_YEARS.includes(year)
      ? year
      : BILLING_YEARS[BILLING_YEARS.length - 1]
  } catch {
    return String(new Date().getFullYear())
  }
}

export function TerminalClient({
  residences,
  collectorName,
  collectorEmail,
  systemSettings,
}: {
  residences: TerminalResidence[]
  collectorName: string
  collectorEmail: string
  systemSettings?: SystemSettings
}) {
  const router = useRouter()
  const now = useNow(1000)

  const [residenceId, setResidenceId] = useState("")
  const [year, setYear] = useState(currentBillingYear)
  const [months, setMonths] = useState<string[]>([])
  const [amountReceived, setAmountReceived] = useState("")
  const [notes, setNotes] = useState("")
  const [formError, setFormError] = useState("")

  // Street sidebar state (keeps main layout fixed)
  const [streetSidebarOpen, setStreetSidebarOpen] = useState(false)
  const [selectedStreet, setSelectedStreet] = useState<string>("")

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState("")

  // Full Page Printing View mode
  const [receipt, setReceipt] = useState<TerminalReceiptData | null>(null)
  const [printed, setPrinted] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [printMethodUsed, setPrintMethodUsed] = useState<string>("")

  function toggleFullscreen() {
    if (typeof document === "undefined") return
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().then(() => {
        setIsFullscreen(true)
      }).catch(() => {
        // Fallback for older webkit
        const el = document.documentElement as any
        if (el.webkitRequestFullscreen) {
          el.webkitRequestFullscreen()
          setIsFullscreen(true)
        }
      })
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().then(() => {
          setIsFullscreen(false)
        }).catch(() => {})
      } else {
        const doc = document as any
        if (doc.webkitExitFullscreen) {
          doc.webkitExitFullscreen()
          setIsFullscreen(false)
        }
      }
    }
  }

  const currencySymbol = systemSettings?.currency_symbol || "₱"
  const systemName = systemSettings?.system_name || "UHVHAI"

  const peso = (value: number) =>
    `${currencySymbol}${value.toLocaleString("en-PH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`

  const selectedResidence = useMemo(
    () => residences.find((r) => r.id === residenceId) ?? null,
    [residences, residenceId]
  )

  // Sort all residences by Street -> Name
  const sortedResidences = useMemo(() => {
    return [...residences].sort((a, b) => {
      const streetCmp = normalizeStreet(a.street).localeCompare(
        normalizeStreet(b.street),
        undefined,
        { sensitivity: "base", numeric: true }
      )
      if (streetCmp !== 0) return streetCmp
      return a.name.localeCompare(b.name, undefined, {
        sensitivity: "base",
        numeric: true,
      })
    })
  }, [residences])

  // All available streets sorted alphabetically with counts
  const availableStreets = useMemo(() => {
    const map = new Map<string, { name: string; total: number; unpaid: number }>()
    for (const res of sortedResidences) {
      const street = normalizeStreet(res.street)
      const unpaidCount =
        BILLING_MONTHS.length -
        res.paid_months.length -
        res.pending_months.length
      const entry = map.get(street) ?? { name: street, total: 0, unpaid: 0 }
      entry.total += 1
      if (unpaidCount > 0) entry.unpaid += 1
      map.set(street, entry)
    }
    return Array.from(map.values()).sort((a, b) =>
      a.name.localeCompare(b.name, undefined, {
        sensitivity: "base",
        numeric: true,
      })
    )
  }, [sortedResidences])

  // Grouped residents per street for the sidebar
  const residencesByStreet = useMemo(() => {
    const filtered = selectedStreet
      ? sortedResidences.filter(
          (r) => normalizeStreet(r.street) === selectedStreet
        )
      : sortedResidences

    const groups = new Map<string, TerminalResidence[]>()
    for (const res of filtered) {
      const street = normalizeStreet(res.street)
      const list = groups.get(street) ?? []
      list.push(res)
      groups.set(street, list)
    }
    return Array.from(groups.entries())
  }, [sortedResidences, selectedStreet])

  const residenceOptions = useMemo(() => {
    const list = selectedStreet
      ? sortedResidences.filter(
          (r) => normalizeStreet(r.street) === selectedStreet
        )
      : sortedResidences

    return list.map((res) => {
      const unpaidCount =
        BILLING_MONTHS.length -
        res.paid_months.length -
        res.pending_months.length
      const streetName = normalizeStreet(res.street)
      const location = [
        res.blk ? `Blk ${res.blk}` : "",
        res.lot ? `Lot ${res.lot}` : "",
      ]
        .filter(Boolean)
        .join(" ")
      return {
        value: res.id,
        label: `${res.name} · ${streetName}${
          location ? ` · ${location}` : ""
        } · ${res.registration_no}${unpaidCount <= 0 ? " (fully paid)" : ""}`,
        disabled: unpaidCount <= 0,
      }
    })
  }, [sortedResidences, selectedStreet])

  const sortedMonths = sortMonths(months)
  const totalDue = sortedMonths.length * MONTHLY_DUES_RATE
  const hasReceivedInput = amountReceived.trim() !== ""
  const receivedValue = hasReceivedInput ? Number(amountReceived) : NaN
  const isAmountShort =
    totalDue > 0 && (!Number.isFinite(receivedValue) || receivedValue < totalDue)
  const changeAmount =
    totalDue > 0 && Number.isFinite(receivedValue)
      ? Number((receivedValue - totalDue).toFixed(2))
      : 0

  // Direct Auto-Print Trigger to IposPrinter when Receipt is ready & auto_direct_print is true
  useEffect(() => {
    if (!receipt || !systemSettings?.auto_direct_print) return
    let cancelled = false
    const timer = setTimeout(async () => {
      if (cancelled) return
      const res = await directPrintTerminal(receipt, systemSettings)
      if (cancelled) return
      if (res.bridgeName) {
        setPrintMethodUsed(`IposPrinter (${res.bridgeName})`)
      } else if (res.printerName) {
        setPrintMethodUsed(res.printerName)
      } else {
        setPrintMethodUsed(res.method)
      }
    }, 1200)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [receipt, systemSettings])

  function resetForm() {
    setResidenceId("")
    setMonths([])
    setAmountReceived("")
    setNotes("")
    setFormError("")
    setSubmitError("")
    setYear(currentBillingYear())
  }

  function handleReview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError("")
    if (!selectedResidence) return setFormError("Search and select a resident.")
    if (!months.length) return setFormError("Select at least one unpaid month.")
    if (totalDue <= 0)
      return setFormError("Total due must be greater than zero.")
    if (!Number.isFinite(receivedValue) || receivedValue < 0)
      return setFormError("Enter the cash amount received.")
    if (receivedValue < totalDue)
      return setFormError(
        `Amount received cannot be less than total due (${peso(totalDue)}). Short by ${peso(totalDue - receivedValue)}.`
      )
    setSubmitError("")
    setConfirmOpen(true)
  }

  async function handleConfirm() {
    if (!selectedResidence || submitting) return
    if (!Number.isFinite(receivedValue) || receivedValue < totalDue) {
      setSubmitError(
        `Amount received cannot be less than total due (${peso(totalDue)}).`
      )
      return
    }
    setSubmitting(true)
    setSubmitError("")
    try {
      const response = await requestJson<{
        success: boolean
        receipt: Omit<TerminalReceiptData, "residence">
      }>(
        "/api/terminal/payment",
        {
          method: "POST",
          body: JSON.stringify({
            residence_id: selectedResidence.id,
            months: sortedMonths,
            amount: totalDue,
            amount_received: receivedValue,
            notes,
          }),
        },
        "Unable to record payment."
      )
      setPrinted(false)
      setReceipt({
        ...response.receipt,
        residence: {
          name: selectedResidence.name,
          registration_no: selectedResidence.registration_no,
          address: [
            residenceAddress(selectedResidence),
            selectedResidence.subdivision,
          ]
            .filter(Boolean)
            .join(", "),
        },
      })
      setConfirmOpen(false)
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "Unable to record payment."
      )
    } finally {
      setSubmitting(false)
    }
  }

  function handleNewTransaction() {
    setReceipt(null)
    setPrinted(false)
    resetForm()
    router.refresh()
  }

  async function handleDirectPrint() {
    if (!receipt) return
    const res = await directPrintTerminal(receipt, systemSettings)
    if (res.bridgeName) {
      setPrintMethodUsed(`IposPrinter (${res.bridgeName})`)
    } else if (res.printerName) {
      setPrintMethodUsed(res.printerName)
    } else {
      setPrintMethodUsed(res.method)
    }
  }

  async function handleSignOut() {
    setSigningOut(true)
    try {
      await signOutStudent()
      router.replace("/login")
      router.refresh()
    } catch {
      setSigningOut(false)
    }
  }

  return (
    <>
      {/* Desktop / tablet: terminal is locked to mobile devices */}
      <main className="hidden min-h-svh items-center justify-center bg-muted/30 p-6 sm:flex print:hidden">
        <Card className="w-full max-w-md text-center [--card-spacing:--spacing(6)]">
          <CardHeader className="justify-items-center">
            <div className="flex items-center gap-3 text-muted-foreground">
              <Monitor className="size-10" />
              <span className="text-2xl">→</span>
              <Smartphone className="size-10 text-primary" />
            </div>
            <CardTitle className="mt-2 text-lg font-semibold">
              Mobile Terminal Only
            </CardTitle>
            <CardDescription className="text-sm">
              The {systemName} transaction terminal is optimized for mobile
              devices with thermal printer support. Please open this page on your
              collector smartphone.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Badge variant="secondary">Signed in as {collectorName}</Badge>
            <Button
              variant="outline"
              className="w-full"
              disabled={signingOut}
              onClick={handleSignOut}
            >
              {signingOut ? (
                <LoaderCircle className="animate-spin" />
              ) : (
                <LogOut />
              )}
              Sign out
            </Button>
          </CardContent>
        </Card>
      </main>

      {/* Mobile view */}
      <div className="flex min-h-screen min-h-svh flex-col bg-muted/30 sm:hidden print:hidden">
        {/* FULL PAGE PRINTING & RECEIPT SCREEN */}
        {receipt ? (
          <main className="flex min-h-screen min-h-svh flex-col bg-background p-4 pb-24">
            <header className="mb-4 flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
                  <CheckCircle2 className="size-5" />
                </div>
                <div>
                  <h1 className="text-base font-bold text-foreground">
                    Direct Print & Receipt
                  </h1>
                  <p className="text-[11px] text-muted-foreground">
                    OR #{receipt.reference_no} • {systemName}
                  </p>
                </div>
              </div>
              <Badge
                variant="outline"
                className="gap-1 border-emerald-400 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
              >
                <Printer className="size-3" />
                {systemSettings?.printer_paper_width || "58mm"}
              </Badge>
            </header>

            {/* Thermal Printer Graphic & Animated Paper */}
            <div className="my-auto py-2">
              <PrinterAnimation
                key={receipt.reference_no}
                data={receipt}
                settings={systemSettings}
                onPrinted={() => setPrinted(true)}
              />
            </div>

            {/* Sticky bottom buttons for reprint or new transaction */}
            <div
              className="fixed inset-x-0 bottom-0 z-20 border-t bg-background/95 px-4 pt-3 pb-3 backdrop-blur"
              style={{
                paddingBottom: "max(0.75rem, env(safe-area-inset-bottom, 0px))",
              }}
            >
              {printMethodUsed && (
                <div className="mb-2 text-center text-[11px] text-muted-foreground">
                  Printer:{" "}
                  <strong className="font-mono text-foreground">
                    {printMethodUsed}
                  </strong>
                </div>
              )}
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="default"
                  size="lg"
                  className="h-12 flex-1 rounded-xl gap-1.5 font-bold text-xs shadow-md"
                  onClick={handleDirectPrint}
                >
                  <Printer className="size-4" />
                  Print IposPrinter
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  className="h-12 flex-1 rounded-xl gap-1.5 font-semibold text-xs"
                  onClick={handleNewTransaction}
                >
                  <CreditCard className="size-4" />
                  New Transaction
                </Button>
              </div>
            </div>
          </main>
        ) : (
          /* TRANSACTION ENTRY SCREEN */
          <main className="flex min-h-screen min-h-svh flex-col overflow-x-hidden">
            {/* Terminal header with Streets Sidebar toggle, Dynamic System Name & Date/Time */}
            <header className="sticky top-0 z-20 bg-primary px-4 pt-4 pb-5 text-primary-foreground shadow-md">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    type="button"
                    className="relative shrink-0 text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground"
                    aria-label="Open streets sidebar"
                    title="Browse streets"
                    onClick={() => setStreetSidebarOpen(true)}
                  >
                    <Menu className="size-5" />
                    {selectedStreet ? (
                      <span className="absolute top-1 right-1 size-2 rounded-full bg-amber-300 ring-2 ring-primary" />
                    ) : null}
                  </Button>
                  <Image
                    src="/logo.svg"
                    alt={`${systemName} logo`}
                    width={36}
                    height={36}
                    className="size-9 shrink-0 rounded-full border-2 border-primary-foreground/40 bg-background"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-bold leading-tight truncate">
                      {systemName} Terminal
                    </p>
                    <p className="truncate text-xs opacity-85">
                      Collector: {collectorName}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    type="button"
                    className="text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground"
                    aria-label="Toggle Fullscreen"
                    title="Toggle Fullscreen"
                    onClick={toggleFullscreen}
                  >
                    <Fullscreen className="size-4" />
                  </Button>
                  <AnimatedThemeToggler />
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    className="text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground"
                    aria-label="Sign out"
                    disabled={signingOut}
                    onClick={handleSignOut}
                  >
                    {signingOut ? (
                      <LoaderCircle className="animate-spin" />
                    ) : (
                      <LogOut />
                    )}
                  </Button>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <Badge
                  variant="secondary"
                  className="h-6 gap-1.5 bg-primary-foreground/15 px-2.5 text-primary-foreground"
                >
                  <CalendarDays className="size-3" />
                  {now
                    ? now.toLocaleDateString("en-PH", {
                        timeZone: "Asia/Manila",
                        weekday: "short",
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })
                    : "—"}
                </Badge>
                <Badge
                  variant="secondary"
                  className="h-6 gap-1.5 bg-primary-foreground/15 px-2.5 font-mono text-primary-foreground"
                >
                  <Clock className="size-3" />
                  {now
                    ? now.toLocaleTimeString("en-PH", {
                        timeZone: "Asia/Manila",
                      })
                    : "—"}
                </Badge>
                <Badge
                  variant="secondary"
                  className="h-6 gap-1.5 bg-primary-foreground/15 px-2.5 text-primary-foreground"
                >
                  <span className="size-1.5 rounded-full bg-emerald-300 shadow-[0_0_6px] shadow-emerald-300" />
                  <Printer className="size-3" />
                  {systemSettings?.printer_paper_width || "58mm"}
                </Badge>
              </div>
            </header>

            <form
              onSubmit={handleReview}
              className="-mt-2 flex flex-1 flex-col gap-4 rounded-t-2xl bg-background px-4 pt-5 pb-28"
            >
              {/* Resident search */}
              <Field>
                <div className="flex items-center justify-between gap-2">
                  <FieldLabel htmlFor="terminal-residence">
                    <UserRound className="size-4" />
                    Resident
                  </FieldLabel>
                  <button
                    type="button"
                    onClick={() => setStreetSidebarOpen(true)}
                    className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary hover:bg-primary/15"
                  >
                    <MapPin className="size-3" />
                    {selectedStreet ? selectedStreet : `Streets (${availableStreets.length})`}
                  </button>
                </div>
                {selectedStreet ? (
                  <div className="flex items-center justify-between rounded-lg border border-primary/20 bg-primary/5 px-2.5 py-1.5 text-xs">
                    <span className="truncate font-medium text-foreground">
                      Filtered street:{" "}
                      <strong className="text-primary">{selectedStreet}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedStreet("")}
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
                    selectedStreet
                      ? `Search resident in ${selectedStreet}…`
                      : "Search resident name or street…"
                  }
                  searchPlaceholder="Search name, street, reg. no., blk/lot…"
                  onValueChange={(value) => {
                    setResidenceId(value)
                    setMonths([])
                    setAmountReceived("")
                    setFormError("")
                  }}
                  className="[&_button]:h-12 [&_button]:text-sm"
                />
              </Field>

              {selectedResidence ? (
                <Card size="sm" className="bg-muted/40">
                  <CardContent className="space-y-1.5 text-xs">
                    <p className="text-sm font-semibold text-foreground">
                      {selectedResidence.name}
                    </p>
                    <p className="flex items-center gap-1.5 text-muted-foreground">
                      <IdCard className="size-3.5 text-primary" />
                      {selectedResidence.registration_no}
                    </p>
                    <p className="flex items-center gap-1.5 text-muted-foreground">
                      <MapPin className="size-3.5 text-primary" />
                      {residenceAddress(selectedResidence) ||
                        "No address on file"}
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <Badge
                        variant="secondary"
                        className="bg-primary/10 text-primary"
                      >
                        {selectedResidence.paid_months.length} paid
                      </Badge>
                      {selectedResidence.pending_months.length ? (
                        <Badge variant="outline">
                          {selectedResidence.pending_months.length} pending
                        </Badge>
                      ) : null}
                      <Badge variant="outline">
                        {BILLING_MONTHS.length -
                          selectedResidence.paid_months.length -
                          selectedResidence.pending_months.length}{" "}
                        unpaid
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed p-6 text-center text-xs text-muted-foreground">
                  <Home className="size-8 opacity-50" />
                  Search and select a resident to view unpaid months.
                </div>
              )}

              {/* Month / year selection */}
              <Field>
                <FieldLabel>
                  <CalendarDays className="size-4" />
                  Applicable Months
                </FieldLabel>
                <MonthPicker
                  year={year}
                  onYearChange={setYear}
                  selected={months}
                  disabled={!selectedResidence}
                  paidMonths={selectedResidence?.paid_months ?? []}
                  pendingMonths={selectedResidence?.pending_months ?? []}
                  onToggle={(month) =>
                    setMonths((current) =>
                      current.includes(month)
                        ? current.filter((m) => m !== month)
                        : [...current, month]
                    )
                  }
                  onSelectMany={(list, select) =>
                    setMonths((current) =>
                      select
                        ? Array.from(new Set([...current, ...list]))
                        : current.filter((m) => !list.includes(m))
                    )
                  }
                />
                {sortedMonths.length ? (
                  <FieldDescription className="text-xs">
                    {sortedMonths.length} month
                    {sortedMonths.length > 1 ? "s" : ""} selected ·{" "}
                    {formatMonthsLabel(sortedMonths)}
                  </FieldDescription>
                ) : null}
              </Field>

              {/* Auto-computed Total Due (₱150/month) */}
              <div className="rounded-xl border border-primary/20 bg-primary/5 p-3.5">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Monthly Dues Rate</span>
                  <span className="font-mono font-semibold text-foreground">
                    {peso(MONTHLY_DUES_RATE)} / month
                  </span>
                </div>
                <div className="mt-1.5 flex items-baseline justify-between">
                  <span className="text-sm font-semibold text-foreground">
                    Total Due ({sortedMonths.length} × {peso(MONTHLY_DUES_RATE)})
                  </span>
                  <span className="font-mono text-2xl font-black text-primary">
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
                      onClick={() => {
                        setAmountReceived(String(totalDue))
                        setFormError("")
                      }}
                      className="rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary hover:bg-primary/20"
                    >
                      Exact ({peso(totalDue)})
                    </button>
                  ) : null}
                </div>
                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-lg font-semibold text-muted-foreground">
                    {currencySymbol}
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
                      setAmountReceived(val)
                      setFormError("")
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
                        totalDue -
                          (Number.isFinite(receivedValue) ? receivedValue : 0)
                      )}
                      )
                    </p>
                  ) : (
                    <div className="mt-1 flex items-center justify-between rounded-lg bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                      <span>Change</span>
                      <span className="font-mono text-sm font-black">
                        {peso(changeAmount)}
                      </span>
                    </div>
                  )
                ) : null}
              </Field>

              <Field>
                <FieldLabel htmlFor="terminal-notes">
                  Notes (optional)
                </FieldLabel>
                <Input
                  id="terminal-notes"
                  value={notes}
                  maxLength={200}
                  placeholder="e.g. Paid in cash"
                  onChange={(e) => setNotes(e.target.value)}
                  disabled={!selectedResidence}
                  className="h-11"
                />
              </Field>

              {formError ? (
                <p
                  role="alert"
                  className="rounded-lg bg-destructive/10 px-3.5 py-3 text-xs text-destructive"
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
                <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    {sortedMonths.length} month
                    {sortedMonths.length === 1 ? "" : "s"} ×{" "}
                    {peso(MONTHLY_DUES_RATE)}
                  </span>
                  <div className="flex items-center gap-2">
                    {totalDue > 0 && hasReceivedInput && !isAmountShort ? (
                      <span className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        Chg: {peso(changeAmount)}
                      </span>
                    ) : null}
                    <span className="font-mono text-base font-bold text-foreground">
                      {peso(totalDue)}
                    </span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-lg"
                    className="size-12 rounded-xl"
                    aria-label="Clear form"
                    onClick={resetForm}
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
          </main>
        )}
      </div>

      {/* Confirmation modal before generating receipt and direct printing */}
      <Dialog
        open={confirmOpen}
        onOpenChange={(open) => {
          if (!submitting) setConfirmOpen(open)
        }}
      >
        <DialogContent className="fixed inset-0 z-50 flex h-full w-full max-w-none flex-col gap-0 rounded-none border-none p-0 sm:inset-auto sm:h-auto sm:max-h-[90svh] sm:max-w-md sm:rounded-2xl sm:border">
          <DialogHeader className="shrink-0 border-b p-4">
            <DialogTitle className="flex items-center gap-2">
              <ReceiptText className="size-4 text-primary" />
              Confirm Payment
            </DialogTitle>
            <DialogDescription>
              Review all transaction details. When confirmed, this will record
              as <span className="font-semibold text-foreground">Paid</span> and
              launch direct printing.
            </DialogDescription>
          </DialogHeader>

          {selectedResidence ? (
            <ScrollArea className="flex-1">
              <div className="space-y-3 p-4 text-sm pb-6">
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
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">
                      Total Due ({sortedMonths.length} × {peso(MONTHLY_DUES_RATE)})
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

          <DialogFooter className="shrink-0 flex-row gap-2 border-t p-4 bg-background">
            <Button
              type="button"
              variant="outline"
              className="h-11 flex-1"
              disabled={submitting}
              onClick={() => setConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              className="h-11 flex-1"
              disabled={submitting}
              onClick={handleConfirm}
            >
              {submitting ? (
                <LoaderCircle className="animate-spin" />
              ) : (
                <Printer />
              )}
              {submitting ? "Processing…" : "Confirm & Print"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Streets & Residents Sidebar (slide-out sheet so main screen stays fixed) */}
      <Sheet open={streetSidebarOpen} onOpenChange={setStreetSidebarOpen}>
        <SheetContent
          side="left"
          className="flex h-full w-[86vw] max-w-sm flex-col gap-0 p-0 print:hidden"
        >
          <SheetHeader className="shrink-0 border-b px-4 py-4">
            <SheetTitle className="flex items-center gap-2 text-base font-bold">
              <MapPin className="size-4 text-primary" />
              Streets &amp; Residents
            </SheetTitle>
            <SheetDescription className="text-xs">
              Browse all available streets and select residents sorted per street.
            </SheetDescription>
          </SheetHeader>

          <ScrollArea className="flex-1">
            <div className="space-y-4 p-4 pb-8">
              {/* All Available Streets */}
              <div className="space-y-2">
                <p className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                  Available Streets ({availableStreets.length})
                </p>
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedStreet("")}
                    className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                      selectedStreet === ""
                        ? "border-primary bg-primary text-primary-foreground"
                        : "bg-muted/40 text-foreground hover:bg-muted"
                    }`}
                  >
                    <span>All Streets</span>
                    <Badge
                      variant={selectedStreet === "" ? "secondary" : "outline"}
                      className="text-[10px]"
                    >
                      {sortedResidences.length}
                    </Badge>
                  </button>

                  {availableStreets.map((st) => {
                    const active = selectedStreet === st.name
                    return (
                      <button
                        key={st.name}
                        type="button"
                        onClick={() => setSelectedStreet(st.name)}
                        className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : "bg-background text-foreground hover:bg-muted/60"
                        }`}
                      >
                        <span className="truncate pr-2 font-semibold">
                          {st.name}
                        </span>
                        <span className="flex shrink-0 items-center gap-1">
                          <Badge
                            variant={active ? "secondary" : "outline"}
                            className="text-[10px]"
                          >
                            {st.total}
                          </Badge>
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
                    <div className="sticky top-0 z-10 flex items-center justify-between rounded-lg bg-muted/90 px-2.5 py-1.5 text-[11px] font-bold text-foreground backdrop-blur">
                      <span className="flex items-center gap-1.5 truncate">
                        <MapPin className="size-3 shrink-0 text-primary" />
                        {streetName}
                      </span>
                      <span className="shrink-0 text-muted-foreground">
                        {list.length}
                      </span>
                    </div>

                    <div className="space-y-1.5 pl-1">
                      {list.map((res) => {
                        const unpaidCount =
                          BILLING_MONTHS.length -
                          res.paid_months.length -
                          res.pending_months.length
                        const isFullyPaid = unpaidCount <= 0
                        const isSelected = residenceId === res.id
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
                            onClick={() => {
                              setResidenceId(res.id)
                              setMonths([])
                              setAmountReceived("")
                              setFormError("")
                              setStreetSidebarOpen(false)
                            }}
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
                              <p className="truncate text-[10px] text-muted-foreground">
                                {res.registration_no}
                                {location ? ` · ${location}` : ""}
                              </p>
                            </div>
                            <Badge
                              variant={isFullyPaid ? "secondary" : "outline"}
                              className="shrink-0 text-[10px]"
                            >
                              {isFullyPaid ? "Paid" : `${unpaidCount} unpaid`}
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

      {/* Hidden thermal print DOM for window.print() */}
      {receipt ? (
        <div className="hidden print:block">
          <TerminalReceipt
            id="terminal-print-receipt"
            data={receipt}
            settings={systemSettings}
          />
        </div>
      ) : null}
    </>
  )
}
