"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import {
  CheckCircle2,
  Download,
  FileBarChart2,
  Filter,
  History,
  Printer,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  currentBillingMonthLabel,
  summarizeResidenceDues,
} from "@/lib/collector-status"
import type { HoaExpenseRecord } from "@/lib/expenses-data"
import { HOA_MONTHLY_DUES_RATE } from "@/lib/hoa-masterlist"
import {
  PERMISSION_ACTION_MONTHS,
  type ResidencePaymentRecord,
  type ResidenceRecord,
} from "@/lib/workspace"

function formatPhp(val: number) {
  return `PHP ${val.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function matchesSelectedMonth(
  payment: ResidencePaymentRecord,
  selectedMonth: string
): boolean {
  if (!selectedMonth || selectedMonth === "all") return true
  const period = (payment.applicable_period || "").toLowerCase()
  if (period.includes(selectedMonth.toLowerCase())) return true
  if (
    payment.months?.some(
      (m) => m.toLowerCase() === selectedMonth.toLowerCase()
    )
  ) {
    return true
  }
  const months = PERMISSION_ACTION_MONTHS as readonly string[]
  const fromIdx = payment.period_from ? months.indexOf(payment.period_from) : -1
  const toIdx = payment.period_to ? months.indexOf(payment.period_to) : -1
  const targetIdx = months.indexOf(selectedMonth)
  if (fromIdx >= 0 && toIdx >= 0 && targetIdx >= 0) {
    return (
      targetIdx >= Math.min(fromIdx, toIdx) &&
      targetIdx <= Math.max(fromIdx, toIdx)
    )
  }
  return false
}

export function ReportsClient({
  residences,
  expenses,
  preparedBy,
  roleLabel,
}: {
  residences: ResidenceRecord[]
  expenses: HoaExpenseRecord[]
  preparedBy: string
  roleLabel: string
}) {
  const [periodFilter, setPeriodFilter] = useState<string>("all")
  const [collectorFilter, setCollectorFilter] = useState<string>("all")
  const currentMonth = currentBillingMonthLabel()

  const allPayments = useMemo(() => {
    return residences
      .flatMap((res) =>
        (res.payments ?? []).map((p) => ({
          ...p,
          residence_id: res.id,
          registration_no: res.registration_no,
          residence_name: res.name,
          street: res.street || "—",
          address: [
            res.house_number ? `#${res.house_number}` : "",
            res.blk ? `Blk ${res.blk}` : "",
            res.lot ? `Lot ${res.lot}` : "",
            res.street,
          ]
            .filter(Boolean)
            .join(", "),
        }))
      )
      .sort((a, b) => (b.created_at ?? 0) - (a.created_at ?? 0))
  }, [residences])

  const collectorOptions = useMemo(() => {
    const names = new Set<string>()
    for (const p of allPayments) {
      if (p.added_by) names.add(p.added_by)
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b))
  }, [allPayments])

  const filteredPayments = useMemo(() => {
    return allPayments.filter((p) => {
      if (!matchesSelectedMonth(p, periodFilter)) return false
      if (collectorFilter !== "all" && p.added_by !== collectorFilter) {
        return false
      }
      return true
    })
  }, [allPayments, periodFilter, collectorFilter])

  const verifiedPayments = useMemo(
    () =>
      filteredPayments.filter(
        (p) => p.status === "Paid" || p.status === "Partially Paid"
      ),
    [filteredPayments]
  )

  const totalCollected = useMemo(
    () => verifiedPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0),
    [verifiedPayments]
  )

  const pendingAmount = useMemo(
    () =>
      filteredPayments
        .filter((p) => p.status === "Pending")
        .reduce((sum, p) => sum + (Number(p.amount) || 0), 0),
    [filteredPayments]
  )

  const totalExpenses = useMemo(
    () => expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0),
    [expenses]
  )

  const netBalance = totalCollected - totalExpenses

  // Daily Collection Consolidation
  const dailySummary = useMemo(() => {
    const map = new Map<
      string,
      {
        date: string
        count: number
        collectorCash: number
        officeCash: number
        bankVerified: number
        total: number
      }
    >()
    for (const p of verifiedPayments) {
      const dateKey =
        p.paid_at?.trim() ||
        (p.created_at
          ? new Date(p.created_at).toISOString().slice(0, 10)
          : "Unspecified")
      const row = map.get(dateKey) ?? {
        date: dateKey,
        count: 0,
        collectorCash: 0,
        officeCash: 0,
        bankVerified: 0,
        total: 0,
      }
      const amt = Number(p.amount) || 0
      row.count += 1
      row.total += amt
      if (p.payment_channel === "Collector Terminal (Cash)") {
        row.collectorCash += amt
      } else if (
        p.payment_channel === "Bank Deposit (Verification)" ||
        p.payment_channel === "Online Payment (GCash / QR Ph)"
      ) {
        row.bankVerified += amt
      } else {
        row.officeCash += amt
      }
      map.set(dateKey, row)
    }
    return Array.from(map.values()).sort((a, b) =>
      b.date.localeCompare(a.date)
    )
  }, [verifiedPayments])

  // Collector / Staff Remittance Consolidation
  const collectorSummary = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string
        verifiedCount: number
        pendingCount: number
        verifiedTotal: number
        pendingTotal: number
      }
    >()
    for (const p of filteredPayments) {
      if (p.status === "Declined") continue
      const key = p.added_by || "System"
      const row = map.get(key) ?? {
        name: key,
        verifiedCount: 0,
        pendingCount: 0,
        verifiedTotal: 0,
        pendingTotal: 0,
      }
      const amt = Number(p.amount) || 0
      if (p.status === "Paid" || p.status === "Partially Paid") {
        row.verifiedCount += 1
        row.verifiedTotal += amt
      } else if (p.status === "Pending") {
        row.pendingCount += 1
        row.pendingTotal += amt
      }
      map.set(key, row)
    }
    return Array.from(map.values()).sort(
      (a, b) => b.verifiedTotal - a.verifiedTotal
    )
  }, [filteredPayments])

  // Household Payment Status Summary
  const householdStatuses = useMemo(() => {
    const targetMonth = periodFilter === "all" ? currentMonth : periodFilter
    return residences.map((res) => {
      const dues = summarizeResidenceDues(res.payments ?? [], targetMonth)
      const verifiedPaid = (res.payments ?? [])
        .filter((p) => p.status === "Paid" || p.status === "Partially Paid")
        .reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
      const hasPending = (res.payments ?? []).some(
        (p) => p.status === "Pending" && matchesSelectedMonth(p, targetMonth)
      )
      const hasPartial = (res.payments ?? []).some(
        (p) =>
          p.status === "Partially Paid" && matchesSelectedMonth(p, targetMonth)
      )
      const unpaidMonths =
        dues.overdue_months.length + (dues.current_month_paid ? 0 : 1)
      const balance = res.dues_exempt
        ? 0
        : unpaidMonths * HOA_MONTHLY_DUES_RATE

      const status = res.dues_exempt
        ? "Exempt"
        : dues.current_month_paid
          ? "Paid"
          : hasPartial
            ? "Partially Paid"
            : hasPending
              ? "Pending Verification"
              : "Unpaid"

      return {
        id: res.id,
        registration_no: res.registration_no,
        name: res.name,
        street: res.street || "—",
        ownership: res.ownership,
        status,
        verifiedPaid,
        balance,
      }
    })
  }, [residences, periodFilter, currentMonth])

  const paidHouseholdCount = householdStatuses.filter(
    (h) => h.status === "Paid" || h.status === "Exempt"
  ).length
  const unpaidHouseholdCount = householdStatuses.filter(
    (h) => h.status === "Unpaid" || h.status === "Partially Paid"
  ).length

  // Unified Accountability & Audit Trail
  const auditEntries = useMemo(() => {
    return residences
      .flatMap((res) =>
        (res.logs ?? []).map((log) => ({
          ...log,
          householdName: res.name,
          registration_no: res.registration_no,
        }))
      )
      .sort((a, b) => (b.created_at ?? 0) - (a.created_at ?? 0))
      .slice(0, 100)
  }, [residences])

  function exportCsv() {
    const periodLabel =
      periodFilter === "all" ? "All Periods" : periodFilter
    const lines = [
      ["UHVHAI CONSOLIDATED FINANCIAL REPORT"],
      ["Period", periodLabel],
      ["Prepared By", `${preparedBy} (${roleLabel})`],
      ["Generated On", new Date().toLocaleString("en-PH", { timeZone: "Asia/Manila" })],
      [],
      ["EXECUTIVE SUMMARY"],
      ["Consolidated Verified Collections", totalCollected.toFixed(2)],
      ["Pending Verification Collections", pendingAmount.toFixed(2)],
      ["Total Operating Expenses", totalExpenses.toFixed(2)],
      ["Net Balance (Collections - Expenses)", netBalance.toFixed(2)],
      [],
      ["DAILY COLLECTION CONSOLIDATION"],
      [
        "Date",
        "Transactions",
        "Collector Cash",
        "Office Walk-in",
        "Online/Bank Verified",
        "Daily Total",
      ],
      ...dailySummary.map((d) => [
        d.date,
        String(d.count),
        d.collectorCash.toFixed(2),
        d.officeCash.toFixed(2),
        d.bankVerified.toFixed(2),
        d.total.toFixed(2),
      ]),
      [],
      ["OPERATING EXPENSES BREAKDOWN"],
      ["Category", "Description", "Amount"],
      ...expenses.map((e) => [
        e.category,
        e.description || "",
        Number(e.amount).toFixed(2),
      ]),
    ]

    const csv = lines
      .map((row) =>
        row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")
      )
      .join("\n")

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `UHVHAI_Financial_Report_${periodLabel.replace(/\s+/g, "_")}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  function printOfficialReport() {
    const win = window.open("", "_blank", "width=920,height=900")
    if (!win) {
      window.print()
      return
    }
    const periodLabel =
      periodFilter === "all" ? "All Billing Periods" : periodFilter
    const generatedAt = new Date().toLocaleString("en-PH", {
      timeZone: "Asia/Manila",
      dateStyle: "long",
      timeStyle: "short",
    })
    const dailyRows = dailySummary.length
      ? dailySummary
          .map(
            (d) =>
              `<tr><td>${d.date}</td><td style="text-align:center">${d.count}</td><td style="text-align:right">${formatPhp(d.collectorCash)}</td><td style="text-align:right">${formatPhp(d.officeCash)}</td><td style="text-align:right">${formatPhp(d.bankVerified)}</td><td style="text-align:right;font-weight:bold">${formatPhp(d.total)}</td></tr>`
          )
          .join("")
      : `<tr><td colspan="6" style="text-align:center;color:#64748b">No verified collections recorded for this period.</td></tr>`

    const expenseRows = expenses
      .map(
        (e) =>
          `<tr><td>${e.category}</td><td>${e.description || "—"}</td><td style="text-align:right;font-weight:bold">${formatPhp(e.amount)}</td></tr>`
      )
      .join("")

    win.document.write(`<!doctype html>
<html>
<head>
  <title>UHVHAI Consolidated Financial Report — ${periodLabel}</title>
  <style>
    body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 28px; }
    .header { text-align: center; border-bottom: 2px solid #15803d; padding-bottom: 12px; margin-bottom: 18px; }
    .header h1 { margin: 0; font-size: 18px; color: #15803d; }
    .header p { margin: 3px 0; font-size: 12px; color: #475569; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 20px; }
    .kpi { border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px; }
    .kpi .lbl { font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: bold; }
    .kpi .val { font-size: 16px; font-weight: bold; margin-top: 4px; }
    h2 { font-size: 14px; color: #15803d; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; margin-top: 20px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 8px; }
    th, td { border: 1px solid #e2e8f0; padding: 7px 8px; text-align: left; }
    th { background: #f1f5f9; font-weight: bold; }
    .sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 42px; font-size: 12px; }
    .sig-line { border-top: 1px solid #334155; padding-top: 6px; margin-top: 36px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>UNITED HILLCREST VILLAGE HOMEOWNERS ASSOCIATION, INC. (UHVHAI)</h1>
    <p>Brgy. Congress 173, Zone 15, District 1, North Caloocan City · Since 1990</p>
    <p><strong>CONSOLIDATED COLLECTION &amp; FINANCIAL SUMMARY REPORT</strong></p>
    <p>Period: <strong>${periodLabel}</strong> · Generated: ${generatedAt}</p>
  </div>

  <div class="kpis">
    <div class="kpi"><div class="lbl">Verified Collections</div><div class="val" style="color:#15803d">${formatPhp(totalCollected)}</div></div>
    <div class="kpi"><div class="lbl">Operating Expenses</div><div class="val">${formatPhp(totalExpenses)}</div></div>
    <div class="kpi"><div class="lbl">Net Balance</div><div class="val" style="color:${netBalance >= 0 ? "#15803d" : "#b91c1c"}">${formatPhp(netBalance)}</div></div>
    <div class="kpi"><div class="lbl">Paid / Unpaid Lots</div><div class="val">${paidHouseholdCount} / ${unpaidHouseholdCount}</div></div>
  </div>

  <h2>1. Daily Collection Consolidation</h2>
  <table>
    <thead><tr><th>Date</th><th style="text-align:center">Txns</th><th style="text-align:right">Collector Cash</th><th style="text-align:right">Office Walk-in</th><th style="text-align:right">Bank / Online</th><th style="text-align:right">Daily Total</th></tr></thead>
    <tbody>${dailyRows}</tbody>
  </table>

  <h2>2. Operating Expenses Summary</h2>
  <table>
    <thead><tr><th>Expense Category</th><th>Description</th><th style="text-align:right">Monthly Amount</th></tr></thead>
    <tbody>${expenseRows}<tr><td colspan="2" style="font-weight:bold">TOTAL MONTHLY OPERATING EXPENSES</td><td style="text-align:right;font-weight:bold">${formatPhp(totalExpenses)}</td></tr></tbody>
  </table>

  <div class="sigs">
    <div><div class="sig-line"><strong>${preparedBy}</strong><br/>Prepared By (${roleLabel})</div></div>
    <div><div class="sig-line"><strong>UHVHAI Board / President</strong><br/>Noted &amp; Reviewed By</div></div>
  </div>
  <script>window.onload = function(){ window.print(); }</script>
</body>
</html>`)
    win.document.close()
  }

  return (
    <div className="grid gap-6">
      {/* FILTER & ONE-CLICK EXPORT TOOLBAR */}
      <div className="flex flex-wrap items-end justify-between gap-3 rounded-xl border bg-card p-4 shadow-xs">
        <div className="flex flex-wrap items-end gap-3">
          <div className="grid gap-1">
            <Label
              htmlFor="rep-period"
              className="flex items-center gap-1 text-xs text-muted-foreground"
            >
              <Filter className="size-3" /> Billing Period
            </Label>
            <select
              id="rep-period"
              value={periodFilter}
              onChange={(e) => setPeriodFilter(e.target.value)}
              className="h-9 rounded-md border bg-background px-3 text-xs"
            >
              <option value="all">All Periods (Consolidated)</option>
              {PERMISSION_ACTION_MONTHS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-1">
            <Label
              htmlFor="rep-collector"
              className="text-xs text-muted-foreground"
            >
              Recorded By (Collector / Officer)
            </Label>
            <select
              id="rep-collector"
              value={collectorFilter}
              onChange={(e) => setCollectorFilter(e.target.value)}
              className="h-9 rounded-md border bg-background px-3 text-xs"
            >
              <option value="all">All Collectors &amp; Officers</option>
              {collectorOptions.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={exportCsv}
            className="gap-1.5"
          >
            <Download className="size-4" />
            Export CSV
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={printOfficialReport}
            className="gap-1.5"
          >
            <Printer className="size-4" />
            Print / Save PDF Report
          </Button>
        </div>
      </div>

      {/* EXECUTIVE KPI CARDS */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              Verified Collections
            </CardTitle>
            <CardAction>
              <CheckCircle2 className="size-4 text-primary" />
            </CardAction>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-xl font-bold text-primary">
              {formatPhp(totalCollected)}
            </p>
            <CardDescription className="mt-1 text-xs">
              {verifiedPayments.length} verified payment
              {verifiedPayments.length === 1 ? "" : "s"}
              {pendingAmount > 0
                ? ` · ${formatPhp(pendingAmount)} pending`
                : ""}
            </CardDescription>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              Operating Expenses
            </CardTitle>
            <CardAction>
              <Wallet className="size-4 text-muted-foreground" />
            </CardAction>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-xl font-bold">
              {formatPhp(totalExpenses)}
            </p>
            <CardDescription className="mt-1 text-xs">
              {expenses.length} active expense line item
              {expenses.length === 1 ? "" : "s"} ·{" "}
              <Link href="/expenses" className="text-primary underline">
                Manage
              </Link>
            </CardDescription>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              Net Financial Balance
            </CardTitle>
            <CardAction>
              <TrendingUp
                className={`size-4 ${netBalance >= 0 ? "text-primary" : "text-destructive"}`}
              />
            </CardAction>
          </CardHeader>
          <CardContent>
            <p
              className={`font-mono text-xl font-bold ${
                netBalance >= 0 ? "text-primary" : "text-destructive"
              }`}
            >
              {formatPhp(netBalance)}
            </p>
            <CardDescription className="mt-1 text-xs">
              Verified collections minus operating expenses
            </CardDescription>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              Household Compliance
            </CardTitle>
            <CardAction>
              <Users className="size-4 text-primary" />
            </CardAction>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold">
              {paidHouseholdCount}{" "}
              <span className="text-sm font-normal text-muted-foreground">
                / {residences.length} paid
              </span>
            </p>
            <CardDescription className="mt-1 text-xs">
              {unpaidHouseholdCount} unpaid or partially paid household
              {unpaidHouseholdCount === 1 ? "" : "s"}
            </CardDescription>
          </CardContent>
        </Card>
      </div>

      {/* 4 REPORT TABS */}
      <Tabs defaultValue="consolidation" className="grid gap-4">
        <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1">
          <TabsTrigger value="consolidation" className="gap-1.5 text-xs">
            <FileBarChart2 className="size-3.5" />
            Collection Consolidation
          </TabsTrigger>
          <TabsTrigger value="financial" className="gap-1.5 text-xs">
            <Wallet className="size-3.5" />
            Collections vs. Expenses
          </TabsTrigger>
          <TabsTrigger value="households" className="gap-1.5 text-xs">
            <Users className="size-3.5" />
            Household Status Summary
          </TabsTrigger>
          <TabsTrigger value="audit" className="gap-1.5 text-xs">
            <History className="size-3.5" />
            System Audit Trail ({auditEntries.length})
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: DAILY & COLLECTOR CONSOLIDATION */}
        <TabsContent value="consolidation" className="grid gap-5">
          <section className="overflow-x-auto rounded-xl border bg-card">
            <div className="border-b bg-muted/30 px-4 py-3">
              <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Daily Collection Consolidation
              </h3>
            </div>
            <table className="w-full min-w-[640px] text-xs">
              <thead>
                <tr className="border-b bg-muted/40 text-left">
                  <th className="p-3 font-medium">Date</th>
                  <th className="p-3 text-center font-medium">Transactions</th>
                  <th className="p-3 text-right font-medium">Collector Cash</th>
                  <th className="p-3 text-right font-medium">Office Walk-in</th>
                  <th className="p-3 text-right font-medium">
                    Bank / Online Proof
                  </th>
                  <th className="p-3 text-right font-semibold">Daily Total</th>
                </tr>
              </thead>
              <tbody>
                {dailySummary.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="p-6 text-center text-muted-foreground"
                    >
                      No verified collections for the selected filter.
                    </td>
                  </tr>
                ) : (
                  dailySummary.map((row) => (
                    <tr key={row.date} className="border-b last:border-b-0">
                      <td className="p-3 font-mono">{row.date}</td>
                      <td className="p-3 text-center">{row.count}</td>
                      <td className="p-3 text-right font-mono">
                        {formatPhp(row.collectorCash)}
                      </td>
                      <td className="p-3 text-right font-mono">
                        {formatPhp(row.officeCash)}
                      </td>
                      <td className="p-3 text-right font-mono">
                        {formatPhp(row.bankVerified)}
                      </td>
                      <td className="p-3 text-right font-mono font-bold text-primary">
                        {formatPhp(row.total)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </section>

          <section className="overflow-x-auto rounded-xl border bg-card">
            <div className="border-b bg-muted/30 px-4 py-3">
              <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Remittance Consolidation by Collector / Officer
              </h3>
            </div>
            <table className="w-full min-w-[540px] text-xs">
              <thead>
                <tr className="border-b bg-muted/40 text-left">
                  <th className="p-3 font-medium">Collector / Officer</th>
                  <th className="p-3 text-center font-medium">Verified Txns</th>
                  <th className="p-3 text-right font-medium">
                    Verified Remittance
                  </th>
                  <th className="p-3 text-center font-medium">Pending Txns</th>
                  <th className="p-3 text-right font-medium">Pending Amount</th>
                </tr>
              </thead>
              <tbody>
                {collectorSummary.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="p-6 text-center text-muted-foreground"
                    >
                      No collector remittance records found.
                    </td>
                  </tr>
                ) : (
                  collectorSummary.map((c) => (
                    <tr key={c.name} className="border-b last:border-b-0">
                      <td className="p-3 font-semibold">{c.name}</td>
                      <td className="p-3 text-center">{c.verifiedCount}</td>
                      <td className="p-3 text-right font-mono font-bold text-primary">
                        {formatPhp(c.verifiedTotal)}
                      </td>
                      <td className="p-3 text-center">{c.pendingCount}</td>
                      <td className="p-3 text-right font-mono text-amber-700 dark:text-amber-300">
                        {formatPhp(c.pendingTotal)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </section>
        </TabsContent>

        {/* TAB 2: COLLECTIONS VS OPERATING EXPENSES */}
        <TabsContent value="financial">
          <section className="overflow-x-auto rounded-xl border bg-card">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/30 px-4 py-3">
              <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Consolidated Financial Summary — Collections vs. Operating
                Expenses
              </h3>
              <Button asChild variant="outline" size="xs">
                <Link href="/expenses">Edit Expenses</Link>
              </Button>
            </div>
            <table className="w-full min-w-[540px] text-xs">
              <thead>
                <tr className="border-b bg-muted/40 text-left">
                  <th className="p-3 font-medium">Category</th>
                  <th className="p-3 font-medium">Description / Notes</th>
                  <th className="p-3 text-right font-medium">Amount (PHP)</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b bg-emerald-50/50 dark:bg-emerald-950/20">
                  <td className="p-3 font-bold text-primary">
                    TOTAL VERIFIED COLLECTIONS
                  </td>
                  <td className="p-3 text-muted-foreground">
                    {verifiedPayments.length} verified dues transactions
                    {periodFilter !== "all" ? ` (${periodFilter})` : ""}
                  </td>
                  <td className="p-3 text-right font-mono text-sm font-bold text-primary">
                    +{formatPhp(totalCollected)}
                  </td>
                </tr>
                {expenses.map((exp) => (
                  <tr key={exp.id} className="border-b">
                    <td className="p-3 font-medium">{exp.category}</td>
                    <td className="p-3 text-muted-foreground">
                      {exp.description || "Monthly operating expense"}
                    </td>
                    <td className="p-3 text-right font-mono">
                      -{formatPhp(exp.amount)}
                    </td>
                  </tr>
                ))}
                <tr className="border-b bg-muted/30 font-semibold">
                  <td className="p-3" colSpan={2}>
                    TOTAL OPERATING EXPENSES
                  </td>
                  <td className="p-3 text-right font-mono">
                    -{formatPhp(totalExpenses)}
                  </td>
                </tr>
                <tr className="bg-card text-sm font-bold">
                  <td className="p-3" colSpan={2}>
                    NET BALANCE (COLLECTIONS − EXPENSES)
                  </td>
                  <td
                    className={`p-3 text-right font-mono ${
                      netBalance >= 0 ? "text-primary" : "text-destructive"
                    }`}
                  >
                    {formatPhp(netBalance)}
                  </td>
                </tr>
              </tbody>
            </table>
          </section>
        </TabsContent>

        {/* TAB 3: HOUSEHOLD PAYMENT STATUS SUMMARY */}
        <TabsContent value="households">
          <section className="overflow-x-auto rounded-xl border bg-card">
            <div className="border-b bg-muted/30 px-4 py-3">
              <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Household Dues Status Summary (
                {periodFilter === "all" ? currentMonth : periodFilter})
              </h3>
            </div>
            <table className="w-full min-w-[640px] text-xs">
              <thead>
                <tr className="border-b bg-muted/40 text-left">
                  <th className="p-3 font-medium">DHSUD-NCR Reg. No.</th>
                  <th className="p-3 font-medium">Homeowner</th>
                  <th className="p-3 font-medium">Street</th>
                  <th className="p-3 font-medium">Type</th>
                  <th className="p-3 font-medium">Status</th>
                  <th className="p-3 text-right font-medium">Total Paid</th>
                  <th className="p-3 text-right font-medium">
                    Remaining Balance
                  </th>
                </tr>
              </thead>
              <tbody>
                {householdStatuses.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="p-6 text-center text-muted-foreground"
                    >
                      No registered households found.
                    </td>
                  </tr>
                ) : (
                  householdStatuses.map((h) => (
                    <tr key={h.id} className="border-b last:border-b-0">
                      <td className="p-3 font-mono text-primary">
                        {h.registration_no}
                      </td>
                      <td className="p-3 font-medium">{h.name}</td>
                      <td className="p-3 text-muted-foreground">{h.street}</td>
                      <td className="p-3">
                        <Badge variant="outline" className="text-[10px]">
                          {h.ownership}
                        </Badge>
                      </td>
                      <td className="p-3">
                        <Badge
                          variant={
                            h.status === "Paid" || h.status === "Exempt"
                              ? "default"
                              : h.status === "Unpaid"
                                ? "destructive"
                                : "secondary"
                          }
                          className="text-[10px]"
                        >
                          {h.status}
                        </Badge>
                      </td>
                      <td className="p-3 text-right font-mono">
                        {formatPhp(h.verifiedPaid)}
                      </td>
                      <td className="p-3 text-right font-mono font-semibold">
                        {formatPhp(h.balance)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </section>
        </TabsContent>

        {/* TAB 4: UNIFIED ACCOUNTABILITY AUDIT TRAIL */}
        <TabsContent value="audit">
          <section className="overflow-x-auto rounded-xl border bg-card">
            <div className="border-b bg-muted/30 px-4 py-3">
              <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Accountability &amp; Change History Log (Latest 100 Actions)
              </h3>
            </div>
            <table className="w-full min-w-[660px] text-xs">
              <thead>
                <tr className="border-b bg-muted/40 text-left">
                  <th className="p-3 font-medium">Date &amp; Time (PHT)</th>
                  <th className="p-3 font-medium">Household</th>
                  <th className="p-3 font-medium">Action</th>
                  <th className="p-3 font-medium">Details</th>
                  <th className="p-3 font-medium">Performed By</th>
                </tr>
              </thead>
              <tbody>
                {auditEntries.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="p-6 text-center text-muted-foreground"
                    >
                      No system audit actions recorded yet.
                    </td>
                  </tr>
                ) : (
                  auditEntries.map((entry) => (
                    <tr
                      key={`${entry.registration_no}-${entry.id}`}
                      className="border-b last:border-b-0"
                    >
                      <td className="p-3 whitespace-nowrap text-muted-foreground">
                        {entry.created_at
                          ? new Date(entry.created_at).toLocaleString("en-PH", {
                              timeZone: "Asia/Manila",
                              dateStyle: "medium",
                              timeStyle: "short",
                            })
                          : "—"}
                      </td>
                      <td className="p-3 font-medium">
                        {entry.householdName}
                        <span className="block font-mono text-[10px] text-muted-foreground">
                          {entry.registration_no}
                        </span>
                      </td>
                      <td className="p-3">
                        <Badge variant="outline" className="text-[10px]">
                          {entry.action}
                        </Badge>
                      </td>
                      <td className="p-3">{entry.details}</td>
                      <td className="p-3 font-medium text-muted-foreground">
                        {entry.actor_name}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </section>
        </TabsContent>
      </Tabs>
    </div>
  )
}
