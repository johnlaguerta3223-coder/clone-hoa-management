"use client"

import { useEffect, useMemo, useState } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import {
  Bluetooth,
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
  Monitor,
  Printer,
  ReceiptText,
  RotateCcw,
  Smartphone,
  UserRound,
  Wallet,
  Zap,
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
import {
  connectWebBluetoothPrinter,
  directPrintTerminal,
  disconnectWebBluetoothPrinter,
  getConnectedBluetoothPrinterName,
  isWebBluetoothSupported,
  printViaWebBluetooth,
  triggerBrowserPrint,
} from "@/lib/thermal-direct-print"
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
  const [amount, setAmount] = useState("")
  const [notes, setNotes] = useState("")
  const [formError, setFormError] = useState("")

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState("")

  // Full Page Printing View mode
  const [receipt, setReceipt] = useState<TerminalReceiptData | null>(null)
  const [printed, setPrinted] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [printMethodUsed, setPrintMethodUsed] = useState<string>("")

  // Web Bluetooth state for Q5PRO / POS Steward direct ESC/POS printing
  const [bluetoothPrinterName, setBluetoothPrinterName] = useState<string | null>(() => getConnectedBluetoothPrinterName())
  const [bluetoothModalOpen, setBluetoothModalOpen] = useState(false)
  const [pairingBluetooth, setPairingBluetooth] = useState(false)
  const [bluetoothError, setBluetoothError] = useState<string | null>(null)

  async function handleConnectBluetooth() {
    setPairingBluetooth(true)
    setBluetoothError(null)
    try {
      const res = await connectWebBluetoothPrinter()
      if (res.success && res.deviceName) {
        setBluetoothPrinterName(res.deviceName)
        setPrintMethodUsed(`Bluetooth: ${res.deviceName}`)
      } else if (res.error) {
        setBluetoothError(res.error)
      }
    } catch (e: any) {
      setBluetoothError(e?.message || "Bluetooth connection failed")
    } finally {
      setPairingBluetooth(false)
    }
  }

  function handleDisconnectBluetooth() {
    disconnectWebBluetoothPrinter()
    setBluetoothPrinterName(null)
    setPrintMethodUsed("")
  }

  async function handleTestPrintBluetooth() {
    const testData: TerminalReceiptData = receipt || {
      reference_no: "TEST-" + Math.floor(1000 + Math.random() * 9000),
      residence: {
        name: "Q5PRO Test Print",
        registration_no: "POS-STEWARD-01",
        address: "Internal 58mm Thermal Head",
      },
      months: ["Jan 2026"],
      applicable_period: "January 2026",
      amount: 100,
      paid_at: new Date().toISOString(),
      created_at: Date.now(),
      status: "Paid",
      collector_name: collectorName,
      notes: "Direct ESC/POS Test via Bluetooth",
    }
    const res = await printViaWebBluetooth(testData, systemSettings)
    if (!res.success && res.error) {
      setBluetoothError(res.error)
    } else {
      setPrintMethodUsed(`Bluetooth Test OK (${bluetoothPrinterName || "Printer"})`)
    }
  }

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

  const residenceOptions = useMemo(
    () =>
      residences.map((res) => {
        const unpaidCount =
          BILLING_MONTHS.length -
          res.paid_months.length -
          res.pending_months.length
        const location = [
          res.blk ? `Blk ${res.blk}` : "",
          res.lot ? `Lot ${res.lot}` : "",
        ]
          .filter(Boolean)
          .join(" ")
        return {
          value: res.id,
          label: `${res.name} · ${res.registration_no}${
            location ? ` · ${location}` : ""
          }${unpaidCount <= 0 ? " (fully paid)" : ""}`,
          disabled: unpaidCount <= 0,
        }
      }),
    [residences]
  )

  const amountValue = Number(amount)
  const sortedMonths = sortMonths(months)

  // Direct Auto-Print Trigger when Receipt is ready & auto_direct_print is true
  useEffect(() => {
    if (!receipt || !systemSettings?.auto_direct_print) return
    let cancelled = false
    const timer = setTimeout(async () => {
      if (cancelled) return
      const res = await directPrintTerminal(receipt, systemSettings)
      if (cancelled) return
      if (res.bridgeName) {
        setPrintMethodUsed(`Hardware bridge: ${res.bridgeName}`)
      } else if (res.printerName) {
        setPrintMethodUsed(`Bluetooth: ${res.printerName}`)
      } else if (!res.requiresPairing) {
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
    setAmount("")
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
    if (!Number.isFinite(amountValue) || amountValue <= 0)
      return setFormError(
        `Enter a valid amount greater than ${currencySymbol}0.00.`
      )
    setSubmitError("")
    setConfirmOpen(true)
  }

  async function handleConfirm() {
    if (!selectedResidence || submitting) return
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
            amount: amountValue,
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
      setPrintMethodUsed(`Hardware bridge: ${res.bridgeName}`)
    } else if (res.printerName) {
      setPrintMethodUsed(`Bluetooth: ${res.printerName}`)
    } else if (res.requiresPairing) {
      setBluetoothModalOpen(true)
      setBluetoothError(
        "Direct thermal printing on Q5PRO requires connecting to the built-in Bluetooth printer. Tap 'Pair Q5PRO Bluetooth Printer' below, or use the Print Dialog button (which is already working)."
      )
    } else {
      setPrintMethodUsed(res.method)
    }
  }

  function handleSystemPrintDialog() {
    if (!receipt) return
    triggerBrowserPrint()
    setPrintMethodUsed("browser_print")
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
      <main className="hidden min-h-svh items-center justify-center bg-muted/30 p-6 sm:flex">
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
      <div className="flex min-h-screen min-h-svh flex-col bg-muted/30 sm:hidden">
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
              <div className="mb-2 flex items-center justify-between px-1 text-[11px] text-muted-foreground">
                <span className="truncate pr-2">
                  Channel:{" "}
                  <strong className="font-mono text-foreground">
                    {printMethodUsed || "Ready"}
                  </strong>
                </span>
                <button
                  type="button"
                  className="flex shrink-0 items-center gap-1 font-semibold text-primary underline underline-offset-2"
                  onClick={() => {
                    setBluetoothError(null)
                    setBluetoothModalOpen(true)
                  }}
                >
                  <Bluetooth className="size-3" />
                  {bluetoothPrinterName ? "BT: Connected" : "Pair Q5PRO BT"}
                </button>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="default"
                  size="lg"
                  className="h-12 flex-1 rounded-xl gap-1.5 font-bold text-xs shadow-md"
                  onClick={handleSystemPrintDialog}
                >
                  <Printer className="size-4" />
                  Print Dialog
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="h-12 flex-1 rounded-xl gap-1.5 font-semibold text-xs border-primary/30 text-primary hover:bg-primary/5"
                  onClick={handleDirectPrint}
                >
                  <Zap className="size-4 text-amber-500 fill-amber-500" />
                  Direct Thermal
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  className="h-12 flex-1 rounded-xl gap-1.5 font-semibold text-xs"
                  onClick={handleNewTransaction}
                >
                  <CreditCard className="size-4" />
                  New Done
                </Button>
              </div>
            </div>
          </main>
        ) : (
          /* TRANSACTION ENTRY SCREEN */
          <main className="flex min-h-screen min-h-svh flex-col">
            {/* Terminal header with Dynamic System Name & Date/Time */}
            <header className="sticky top-0 z-20 bg-primary px-4 pt-4 pb-5 text-primary-foreground shadow-md">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Image
                    src="/logo.svg"
                    alt={`${systemName} logo`}
                    width={40}
                    height={40}
                    className="size-10 rounded-full border-2 border-primary-foreground/40 bg-background"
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
                    className="relative text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground"
                    aria-label="Printer Setup"
                    title="Thermal Printer Setup"
                    onClick={() => {
                      setBluetoothError(null)
                      setBluetoothModalOpen(true)
                    }}
                  >
                    <Bluetooth className="size-4" />
                    {bluetoothPrinterName && (
                      <span className="absolute top-1 right-1 size-2 rounded-full bg-emerald-400 ring-2 ring-primary" />
                    )}
                  </Button>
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
                <FieldLabel htmlFor="terminal-residence">
                  <UserRound className="size-4" />
                  Resident
                </FieldLabel>
                <SearchDropdown
                  id="terminal-residence"
                  value={residenceId}
                  options={residenceOptions}
                  placeholder="Search resident name…"
                  searchPlaceholder="Search name, reg. no., blk/lot…"
                  onValueChange={(value) => {
                    setResidenceId(value)
                    setMonths([])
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

              {/* Amount */}
              <Field>
                <FieldLabel htmlFor="terminal-amount">
                  <Wallet className="size-4" />
                  Amount Received
                </FieldLabel>
                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-lg font-semibold text-muted-foreground">
                    {currencySymbol}
                  </span>
                  <Input
                    id="terminal-amount"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    disabled={!selectedResidence}
                    className="h-14 pl-8 text-right font-mono text-2xl font-bold"
                  />
                </div>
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
              <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-background/95 px-4 pt-3 pb-3 backdrop-blur" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom, 0px))" }}>
                <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    {sortedMonths.length} month
                    {sortedMonths.length === 1 ? "" : "s"}
                  </span>
                  <span className="font-mono text-base font-bold text-foreground">
                    {peso(Number.isFinite(amountValue) ? amountValue : 0)}
                  </span>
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
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Total Amount</span>
                  <span className="font-mono text-xl font-black text-primary">
                    {peso(amountValue || 0)}
                  </span>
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

      {/* Bluetooth Thermal Printer Setup Modal for Q5PRO / POS Steward */}
      <Dialog open={bluetoothModalOpen} onOpenChange={setBluetoothModalOpen}>
        <DialogContent className="max-w-md rounded-2xl p-5">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Bluetooth className="size-5" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold">
                  Q5PRO Thermal Printer Setup
                </DialogTitle>
                <DialogDescription className="text-xs">
                  Direct ESC/POS hardware printing (POS Steward / Android 6.0)
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div className="flex items-center justify-between rounded-xl border bg-muted/40 p-3">
              <div className="space-y-0.5">
                <p className="font-semibold text-foreground">Bluetooth Status</p>
                <p className="text-[11px] text-muted-foreground">
                  {bluetoothPrinterName
                    ? `Connected to: ${bluetoothPrinterName}`
                    : "Not paired yet"}
                </p>
              </div>
              <Badge
                variant={bluetoothPrinterName ? "default" : "outline"}
                className="gap-1 font-semibold"
              >
                {bluetoothPrinterName ? (
                  <>
                    <CheckCircle2 className="size-3 text-emerald-400" />
                    Connected
                  </>
                ) : (
                  "Disconnected"
                )}
              </Badge>
            </div>

            {bluetoothError && (
              <div className="rounded-xl border border-destructive/25 bg-destructive/10 p-3 text-destructive text-xs">
                <p className="font-semibold">Notice</p>
                <p className="mt-0.5 text-[11px] leading-relaxed">
                  {bluetoothError}
                </p>
              </div>
            )}

            <div className="space-y-1.5 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-[11px] text-amber-950 dark:text-amber-200">
              <p className="font-bold">Q5PRO Device Instructions:</p>
              <p>
                1. Ensure <strong>Bluetooth</strong> is turned <strong>ON</strong> in your Q5PRO Android Settings.
              </p>
              <p>
                2. Tap <strong>Pair Q5PRO Bluetooth Printer</strong> below and choose your built-in printer (usually named <strong>InnerPrinter</strong>, <strong>Q5_Printer</strong>, or <strong>POS-58</strong>).
              </p>
              <p>
                3. Once paired, <strong>Direct Thermal</strong> will instantly print to the 58mm thermal head with zero dialogs!
              </p>
            </div>
          </div>

          <DialogFooter className="flex-col gap-2 sm:flex-col">
            {!bluetoothPrinterName ? (
              <Button
                type="button"
                className="h-11 w-full gap-2 rounded-xl font-bold"
                disabled={pairingBluetooth}
                onClick={handleConnectBluetooth}
              >
                {pairingBluetooth ? (
                  <LoaderCircle className="size-4 animate-spin" />
                ) : (
                  <Bluetooth className="size-4" />
                )}
                Pair Q5PRO Bluetooth Printer
              </Button>
            ) : (
              <div className="flex w-full gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 flex-1 gap-1.5 rounded-xl font-semibold"
                  onClick={handleTestPrintBluetooth}
                >
                  <Printer className="size-4" />
                  Test Print
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  className="h-11 rounded-xl font-semibold"
                  onClick={handleDisconnectBluetooth}
                >
                  Disconnect
                </Button>
              </div>
            )}
            <Button
              type="button"
              variant="secondary"
              className="h-10 w-full rounded-xl font-semibold"
              onClick={() => setBluetoothModalOpen(false)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
