import React, { useCallback, useEffect, useMemo, useState } from "react"
import { StyleSheet, View } from "react-native"
import { ConfirmSheet } from "../components/ConfirmSheet"
import { PaymentForm } from "../components/PaymentForm"
import { ReceiptView } from "../components/ReceiptView"
import { StreetsDrawer } from "../components/StreetsDrawer"
import { TerminalHeader } from "../components/TerminalHeader"
import {
  BILLING_MONTHS,
  calculatePaymentPromo,
  sortMonths,
} from "../lib/payment-months"
import { theme } from "../lib/theme"
import {
  MONTHLY_DUES_RATE,
  compactResidenceAddress,
  currentBillingYear,
  formatCurrency,
  normalizeStreet,
  stubResidenceAddress,
  type StreetSummary,
  type TerminalBootstrapData,
  type TerminalReceiptData,
  type TerminalResidence,
} from "../lib/types"
import {
  fetchTerminalData,
  signOutCollector,
  submitTerminalPayment,
} from "../services/api"
import { directPrintTerminal } from "../services/thermal-print"

export function TerminalScreen({
  initialData,
  onSignedOut,
}: {
  initialData: TerminalBootstrapData
  onSignedOut: () => void
}) {
  const [data, setData] = useState<TerminalBootstrapData>(initialData)
  const [now, setNow] = useState(() => new Date())
  const [refreshing, setRefreshing] = useState(false)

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

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const refreshData = useCallback(async () => {
    setRefreshing(true)
    try {
      const next = await fetchTerminalData()
      setData(next)
    } catch {
      // Keep current list on transient network failure
    } finally {
      setRefreshing(false)
    }
  }, [])

  const { residences, currentMonth, collectorName, systemSettings } = data
  const currencySymbol = systemSettings?.currency_symbol || "PHP"
  const systemName = systemSettings?.system_name || "UHVHAI"
  const peso = useCallback(
    (value: number) => formatCurrency(value, currencySymbol),
    [currencySymbol]
  )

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

  const overdueCount = useMemo(
    () => residences.filter((r) => r.overdue_months.length > 0).length,
    [residences]
  )

  const residencesByStreet = useMemo(() => {
    const filtered = sortedResidences.filter(
      (r) =>
        (!selectedStreet || normalizeStreet(r.street) === selectedStreet) &&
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
  }, [sortedResidences, selectedStreet, overdueOnly])

  const residenceOptions = useMemo(() => {
    const list = sortedResidences.filter(
      (r) =>
        (!selectedStreet || normalizeStreet(r.street) === selectedStreet) &&
        (!overdueOnly || r.overdue_months.length > 0)
    )

    return list.map((res) => {
      const unpaidCount =
        BILLING_MONTHS.length -
        res.paid_months.length -
        res.pending_months.length
      return {
        value: res.id,
        label: [
          res.name,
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
  }, [sortedResidences, selectedStreet, overdueOnly])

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
      setPrintMethodUsed(res.printerName || res.method)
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

  function handleSelectResidence(id: string) {
    setResidenceId(id)
    setMonths([])
    setAmountReceived("")
    setFormError("")
    setStreetSidebarOpen(false)
  }

  function handleReview() {
    setFormError("")
    if (!selectedResidence) {
      setFormError("Search and select a resident.")
      return
    }
    if (!months.length) {
      setFormError("Select at least one unpaid month.")
      return
    }
    if (totalDue <= 0) {
      setFormError("Total due must be greater than zero.")
      return
    }
    if (!Number.isFinite(receivedValue) || receivedValue < 0) {
      setFormError("Enter the cash amount received.")
      return
    }
    if (receivedValue < totalDue) {
      setFormError(
        `Amount received cannot be less than total due (${peso(totalDue)}). Short by ${peso(totalDue - receivedValue)}.`
      )
      return
    }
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
      const response = await submitTerminalPayment({
        residence_id: selectedResidence.id,
        months: sortedMonths,
        amount: totalDue,
        amount_received: receivedValue,
        notes,
      })
      setPrinted(false)
      setPrintMethodUsed("")
      const remainingOverdue = selectedResidence.overdue_months.filter(
        (m) => !sortedMonths.includes(m)
      )
      const isGoodStanding = remainingOverdue.length === 0
      setReceipt({
        ...response.receipt,
        channel: "Field Collector (Cash)",
        good_standing: isGoodStanding,
        standing: isGoodStanding ? "GOOD STANDING (Q)" : "WITH ARREARS",
        residence: {
          name: selectedResidence.name,
          registration_no: selectedResidence.registration_no,
          address:
            compactResidenceAddress(selectedResidence) ||
            selectedResidence.subdivision ||
            "—",
          stub_address:
            stubResidenceAddress(selectedResidence) ||
            selectedResidence.subdivision ||
            "—",
          ownership: selectedResidence.ownership || "Owner",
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
    setPrintMethodUsed(res.printerName || res.method)
  }

  function handleNewTransaction() {
    setReceipt(null)
    setPrinted(false)
    setPrintMethodUsed("")
    resetForm()
    void refreshData()
  }

  async function handleSignOut() {
    setSigningOut(true)
    try {
      await signOutCollector()
      onSignedOut()
    } catch {
      setSigningOut(false)
    }
  }

  return (
    <View style={styles.root}>
      {receipt ? (
        <ReceiptView
          receipt={receipt}
          systemSettings={systemSettings}
          printMethodUsed={printMethodUsed}
          onPrinted={() => setPrinted(true)}
          onDirectPrint={handleDirectPrint}
          onNewTransaction={handleNewTransaction}
        />
      ) : (
        <View style={styles.main}>
          <TerminalHeader
            systemName={systemName}
            collectorName={collectorName}
            now={now}
            hasStreetFilter={Boolean(selectedStreet)}
            refreshing={refreshing}
            signingOut={signingOut}
            onOpenStreets={() => setStreetSidebarOpen(true)}
            onRefresh={refreshData}
            onSignOut={handleSignOut}
          />

          <PaymentForm
            residenceId={residenceId}
            selectedResidence={selectedResidence}
            residenceOptions={residenceOptions}
            selectedStreet={selectedStreet}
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
            peso={peso}
            currentMonth={currentMonth}
            overdueOnly={overdueOnly}
            overdueCount={overdueCount}
            refreshing={refreshing}
            onRefresh={refreshData}
            onToggleOverdueOnly={() => setOverdueOnly((v) => !v)}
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
        </View>
      )}

      <ConfirmSheet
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
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirm}
      />

      <StreetsDrawer
        open={streetSidebarOpen}
        onClose={() => setStreetSidebarOpen(false)}
        availableStreets={availableStreets}
        selectedStreet={selectedStreet}
        onSelectStreet={setSelectedStreet}
        residencesByStreet={residencesByStreet}
        selectedResidenceId={residenceId}
        onSelectResidence={handleSelectResidence}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.background,
  },
  main: {
    flex: 1,
    backgroundColor: theme.primary,
  },
})
