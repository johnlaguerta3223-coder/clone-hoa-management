"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import {
  TerminalReceipt,
  type TerminalReceiptData,
} from "@/components/terminal/terminal-receipt"
import { useNow } from "@/components/workspace/dashboard/hooks/use-now"
import {
  BILLING_MONTHS,
  calculatePaymentPromo,
  sortMonths,
} from "@/lib/payment-months"
import type { SystemSettings } from "@/lib/system-settings"
import { directPrintTerminal } from "@/lib/thermal-direct-print"
import { requestJson } from "@/services/api-client"
import { signOutStudent } from "@/services/auth-service"
import { ConfirmDialog } from "./confirm-dialog"
import { DesktopLock } from "./desktop-lock"
import { PaymentForm } from "./payment-form"
import { ReceiptView } from "./receipt-view"
import { StreetsSidebar } from "./streets-sidebar"
import { TerminalHeader } from "./terminal-header"
import {
  MONTHLY_DUES_RATE,
  currentBillingYear,
  formatCurrency,
  normalizeStreet,
  residenceAddress,
  type StreetSummary,
  type TerminalResidence,
} from "./types"

export type { TerminalResidence } from "./types"

export const DESIGNATED_STREETS_FILTER = "__DESIGNATED__"

function normalizeStreetKey(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/\b(street|st\.?)\b/g, "")
    .replace(/\bmalugay\b/g, "malugai")
    .replace(/\bbanayo\b/g, "banuyo")
    .replace(/\bacasia\b/g, "acacia")
    .replace(/\btangulie\b/g, "tanguile")
    .replace(/\s+/g, " ")
    .trim()
}

function streetMatchesTarget(residenceStreet: string, targetStreet: string) {
  const resKey = normalizeStreetKey(residenceStreet)
  const targetKey = normalizeStreetKey(targetStreet)
  if (!resKey || !targetKey) return false
  if (resKey === targetKey) return true
  // Handle Narra variants (e.g., "Narra", "Narra St. P3", "Narra 1 & 2", "Narra 3")
  if (targetKey.startsWith("narra") && resKey.startsWith("narra")) {
    if (targetKey.includes("3")) {
      return resKey.includes("3") || resKey.includes("p3")
    }
    if (targetKey.includes("1") || targetKey.includes("2")) {
      return (
        resKey === "narra" ||
        resKey.includes("1") ||
        resKey.includes("2") ||
        resKey.includes("p1") ||
        resKey.includes("p2")
      )
    }
    return true
  }
  return resKey.includes(targetKey) || targetKey.includes(resKey)
}

export function TerminalClient({
  residences,
  assignedStreets = [],
  currentMonth,
  collectorName,
  systemSettings,
}: {
  residences: TerminalResidence[]
  assignedStreets?: string[]
  currentMonth: string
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

  const [streetSidebarOpen, setStreetSidebarOpen] = useState(false)
  const [selectedStreet, setSelectedStreet] = useState("")
  const [overdueOnly, setOverdueOnly] = useState(false)

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState("")

  const [receipt, setReceipt] = useState<TerminalReceiptData | null>(null)
  const [, setPrinted] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [printMethodUsed, setPrintMethodUsed] = useState("")

  const currencySymbol = systemSettings?.currency_symbol || "PHP"
  const systemName = systemSettings?.system_name || "UHVHAI"
  const peso = (value: number) => formatCurrency(value, currencySymbol)

  const selectedResidence = useMemo(
    () => residences.find((r) => r.id === residenceId) ?? null,
    [residences, residenceId]
  )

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

  const availableStreets = useMemo<StreetSummary[]>(() => {
    const map = new Map<string, StreetSummary>()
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

  const designatedStreetSummaries = useMemo<StreetSummary[]>(() => {
    return assignedStreets.map((assignedName) => {
      let total = 0
      let unpaid = 0
      for (const res of sortedResidences) {
        if (!streetMatchesTarget(normalizeStreet(res.street), assignedName)) {
          continue
        }
        total += 1
        const unpaidCount =
          BILLING_MONTHS.length -
          res.paid_months.length -
          res.pending_months.length
        if (unpaidCount > 0) unpaid += 1
      }
      return { name: assignedName, total, unpaid }
    })
  }, [assignedStreets, sortedResidences])

  const otherStreets = useMemo<StreetSummary[]>(() => {
    if (!assignedStreets.length) return availableStreets
    return availableStreets.filter(
      (st) =>
        !assignedStreets.some((assigned) =>
          streetMatchesTarget(st.name, assigned)
        )
    )
  }, [availableStreets, assignedStreets])

  const matchesActiveStreetFilter = (street: string) => {
    if (!selectedStreet) return true
    if (selectedStreet === DESIGNATED_STREETS_FILTER) {
      return assignedStreets.some((assigned) =>
        streetMatchesTarget(street, assigned)
      )
    }
    return streetMatchesTarget(street, selectedStreet)
  }

  const overdueCount = useMemo(
    () => residences.filter((r) => r.overdue_months.length > 0).length,
    [residences]
  )

  const residencesByStreet = useMemo(() => {
    const filtered = sortedResidences.filter(
      (r) =>
        matchesActiveStreetFilter(normalizeStreet(r.street)) &&
        (!overdueOnly || r.overdue_months.length > 0)
    )

    const groups = new Map<string, TerminalResidence[]>()
    for (const res of filtered) {
      const street = normalizeStreet(res.street)
      const list = groups.get(street) ?? []
      list.push(res)
      groups.set(street, list)
    }
    return Array.from(groups.entries())
  }, [sortedResidences, selectedStreet, overdueOnly, assignedStreets])

  const residenceOptions = useMemo(() => {
    const list = sortedResidences.filter(
      (r) =>
        matchesActiveStreetFilter(normalizeStreet(r.street)) &&
        (!overdueOnly || r.overdue_months.length > 0)
    )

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
        label: [
          res.name,
          streetName ? `· ${streetName}` : "",
          location ? `(${location})` : "",
          unpaidCount <= 0
            ? "• fully paid"
            : res.overdue_months.length
              ? `• overdue ${res.overdue_months.length} mo`
              : "",
          res.status_is_manual ? `• ${res.status}` : "",
        ]
          .filter(Boolean)
          .join(" "),
        disabled: unpaidCount <= 0,
      }
    })
  }, [sortedResidences, selectedStreet, overdueOnly, assignedStreets])

  const sortedMonths = useMemo(() => sortMonths(months), [months])
  const promo = useMemo(
    () => calculatePaymentPromo(sortedMonths, MONTHLY_DUES_RATE),
    [sortedMonths]
  )
  const totalDue = promo.totalDue
  const hasReceivedInput = amountReceived.trim() !== ""
  const receivedValue = hasReceivedInput ? Number(amountReceived) : NaN
  const isAmountShort =
    totalDue > 0 && (!Number.isFinite(receivedValue) || receivedValue < totalDue)
  const changeAmount =
    totalDue > 0 && Number.isFinite(receivedValue)
      ? Number((receivedValue - totalDue).toFixed(2))
      : 0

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

  function toggleFullscreen() {
    if (typeof document === "undefined") return
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {
        const el = document.documentElement as unknown as {
          webkitRequestFullscreen?: () => void
        }
        el.webkitRequestFullscreen?.()
      })
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {})
    } else {
      const doc = document as unknown as {
        webkitExitFullscreen?: () => void
      }
      doc.webkitExitFullscreen?.()
    }
  }

  function resetForm() {
    setResidenceId("")
    setMonths([])
    setAmountReceived("")
    setNotes("")
    setFormError("")
    setSubmitError("")
    setYear(currentBillingYear())
  }

  function handleSelectResidence(id: string) {
    setResidenceId(id)
    setMonths([])
    setAmountReceived("")
    setFormError("")
    setStreetSidebarOpen(false)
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

  function handleNewTransaction() {
    setReceipt(null)
    setPrinted(false)
    resetForm()
    router.refresh()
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
      <DesktopLock
        systemName={systemName}
        collectorName={collectorName}
        signingOut={signingOut}
        onSignOut={handleSignOut}
      />

      <div className="flex min-h-screen min-h-svh flex-col bg-muted/30 sm:hidden print:hidden">
        {receipt ? (
          <ReceiptView
            receipt={receipt}
            systemName={systemName}
            systemSettings={systemSettings}
            printMethodUsed={printMethodUsed}
            onPrinted={() => setPrinted(true)}
            onDirectPrint={handleDirectPrint}
            onNewTransaction={handleNewTransaction}
          />
        ) : (
          <main className="flex min-h-screen min-h-svh flex-col overflow-x-hidden">
            <TerminalHeader
              systemName={systemName}
              collectorName={collectorName}
              now={now}
              systemSettings={systemSettings}
              hasStreetFilter={Boolean(selectedStreet)}
              signingOut={signingOut}
              onOpenStreets={() => setStreetSidebarOpen(true)}
              onToggleFullscreen={toggleFullscreen}
              onSignOut={handleSignOut}
            />

            <PaymentForm
              residenceId={residenceId}
              selectedResidence={selectedResidence}
              residenceOptions={residenceOptions}
              selectedStreet={
                selectedStreet === DESIGNATED_STREETS_FILTER
                  ? "My Designated Streets"
                  : selectedStreet
              }
              streetCount={availableStreets.length}
              year={year}
              months={months}
              sortedMonths={sortedMonths}
              promo={promo}
              totalDue={totalDue}
              amountReceived={amountReceived}
              hasReceivedInput={hasReceivedInput}
              receivedValue={receivedValue}
              isAmountShort={isAmountShort}
              changeAmount={changeAmount}
              notes={notes}
              formError={formError}
              currencySymbol={currencySymbol}
              peso={peso}
              currentMonth={currentMonth}
              overdueOnly={overdueOnly}
              overdueCount={overdueCount}
              onToggleOverdueOnly={() => setOverdueOnly((value) => !value)}
              onOpenStreets={() => setStreetSidebarOpen(true)}
              onClearStreet={() => setSelectedStreet("")}
              onSelectResidence={handleSelectResidence}
              onYearChange={setYear}
              onToggleMonth={(month) =>
                setMonths((current) =>
                  current.includes(month)
                    ? current.filter((m) => m !== month)
                    : [...current, month]
                )
              }
              onSelectManyMonths={(list, select) =>
                setMonths((current) =>
                  select
                    ? Array.from(new Set([...current, ...list]))
                    : current.filter((m) => !list.includes(m))
                )
              }
              onAmountReceivedChange={(val) => {
                setAmountReceived(val)
                setFormError("")
              }}
              onNotesChange={setNotes}
              onReset={resetForm}
              onSubmit={handleReview}
            />
          </main>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        submitting={submitting}
        selectedResidence={selectedResidence}
        sortedMonths={sortedMonths}
        collectorName={collectorName}
        systemName={systemName}
        now={now}
        notes={notes}
        promo={promo}
        totalDue={totalDue}
        receivedValue={receivedValue}
        changeAmount={changeAmount}
        submitError={submitError}
        peso={peso}
        onOpenChange={setConfirmOpen}
        onConfirm={handleConfirm}
      />

      <StreetsSidebar
        open={streetSidebarOpen}
        onOpenChange={setStreetSidebarOpen}
        collectorName={collectorName}
        designatedStreets={designatedStreetSummaries}
        otherStreets={otherStreets}
        designatedFilterValue={DESIGNATED_STREETS_FILTER}
        totalResidences={sortedResidences.length}
        selectedStreet={selectedStreet}
        onSelectStreet={setSelectedStreet}
        residencesByStreet={residencesByStreet}
        selectedResidenceId={residenceId}
        onSelectResidence={handleSelectResidence}
      />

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
