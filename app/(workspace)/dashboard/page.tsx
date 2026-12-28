import Link from "next/link"
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  History,
  House,
  MapPin,
  Megaphone,
  Receipt,
  ShieldCheck,
  Sparkles,
  User,
  UserCheck,
  Users,
  Wallet,
  XCircle,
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
import { DisplayValue } from "@/components/ui/display-value"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  AdminDashboardAnalytics,
  type MonthlyPaymentPoint,
  type ResidenceStatusSlice,
} from "@/components/workspace/dashboard/admin-analytics"
import { DelinquencyRiskAnalytics } from "@/components/workspace/dashboard/delinquency-analytics"
import { UserBanner } from "@/components/workspace/dashboard/user-banner.card"
import { StatementOfAccountButton } from "@/components/workspace/statement-of-account"
import {
  currentBillingMonthLabel,
  effectiveCollectorStatus,
  summarizeResidenceDues,
} from "@/lib/collector-status"
import { scanHouseholdDataQuality } from "@/lib/duplicate-detection"
import { loadHoaExpenses } from "@/lib/expenses-data"
import {
  HOA_TARGET_HOUSEHOLDS,
  HOA_TARGET_MONTHLY_COLLECTION,
} from "@/lib/hoa-masterlist"
import { MONTH_NAMES } from "@/lib/payment-months"
import { requirePageAccess } from "@/lib/session"
import { evaluateHouseholdStanding } from "@/lib/standing"
import { loadWorkspace } from "@/lib/workspace-data"
import type { ResidencePaymentRecord, ResidenceRecord } from "@/lib/workspace"

function extractPaymentYearMonth(
  paidAt: string,
  createdAt?: number
): { year: string; monthIndex: number } | null {
  const isoMatch = paidAt?.trim().match(/^(\d{4})-(\d{2})-\d{2}/)
  if (isoMatch) {
    const monthIndex = Number(isoMatch[2]) - 1
    if (monthIndex >= 0 && monthIndex <= 11) {
      return { year: isoMatch[1], monthIndex }
    }
  }

  const parsed = paidAt ? Date.parse(paidAt) : NaN
  const ts = Number.isFinite(parsed) ? parsed : createdAt
  if (!ts || !Number.isFinite(ts)) return null

  const manilaIso = new Date(ts).toLocaleDateString("en-CA", {
    timeZone: "Asia/Manila",
  })
  const fallbackMatch = manilaIso.match(/^(\d{4})-(\d{2})-\d{2}$/)
  if (!fallbackMatch) return null
  const monthIndex = Number(fallbackMatch[2]) - 1
  if (monthIndex < 0 || monthIndex > 11) return null
  return { year: fallbackMatch[1], monthIndex }
}

function formatRemittanceDateStr(value: string, fallbackTimestamp?: number) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [yyyy, mm, dd] = value.split("-")
    return `${dd}/${mm}/${yyyy}`
  }
  if (value) return value
  if (fallbackTimestamp) {
    return new Date(fallbackTimestamp).toLocaleDateString("en-GB", {
      timeZone: "Asia/Manila",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    })
  }
  return "—"
}

type DashboardPaymentItem = ResidencePaymentRecord & {
  residence: ResidenceRecord
}

export default async function DashboardPage() {
  const session = await requirePageAccess("dashboard")
  const [data, hoaExpenses] = await Promise.all([
    loadWorkspace(session),
    loadHoaExpenses(),
  ])

  const activeResidences = data.residences.filter(
    (item) => item.is_deleted === 0
  )
  const activeAnnouncements = data.announcements.filter(
    (item) => item.active && item.is_deleted === 0
  )

  const totalAdmin = data.people.filter(
    (p) => p.role === 2 || p.role === 3
  ).length
  const totalCollector = data.people.filter((p) => p.role === 4).length
  const totalResidence = activeResidences.length

  const activeAccountsCount = data.people.filter((p) => p.active).length
  const inactiveAccountsCount = data.people.filter((p) => !p.active).length
  const activeResidencesCount = activeResidences.filter((r) => r.active).length
  const inactiveResidencesCount = activeResidences.filter(
    (r) => !r.active
  ).length

  const totalActive = activeAccountsCount + activeResidencesCount
  const totalNotActive = inactiveAccountsCount + inactiveResidencesCount

  // Flatten all payments across active residences
  const allPayments: DashboardPaymentItem[] = activeResidences
    .flatMap((res) =>
      (res.payments ?? []).map((payment) => ({
        ...payment,
        residence: res,
      }))
    )
    .sort((a, b) => (b.created_at ?? 0) - (a.created_at ?? 0))

  // Calculate Total Paid (including verified Partially Paid) and Total Pending amounts & counts
  const totalPaidAmount = allPayments
    .filter((p) => p.status === "Paid" || p.status === "Partially Paid")
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
  const totalPaidCount = allPayments.filter(
    (p) => p.status === "Paid" || p.status === "Partially Paid"
  ).length

  const totalPendingAmount = allPayments
    .filter((p) => p.status === "Pending")
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
  const totalPendingCount = allPayments.filter(
    (p) => p.status === "Pending"
  ).length

  // Match residence record for role === 5 (Residence user)
  const myResidence =
    session.role === 5
      ? (activeResidences.find(
          (r) =>
            r.account_id === session.userId ||
            (r.email &&
              session.email &&
              r.email.toLowerCase() === session.email.toLowerCase()) ||
            r.name.toLowerCase() === session.name.toLowerCase()
        ) ?? null)
      : null

  const residentPayments: DashboardPaymentItem[] = myResidence
    ? (myResidence.payments ?? [])
        .map((payment) => ({
          ...payment,
          residence: myResidence,
        }))
        .sort((a, b) => (b.created_at ?? 0) - (a.created_at ?? 0))
    : allPayments.slice(0, 15)

  const unpaidResidencesCount = activeResidences.filter(
    (res) => !(res.payments ?? []).some((p) => p.status === "Paid")
  ).length

  const isPresident = session.role === 1
  const isSecretary = session.role === 2
  const isTreasurer = session.role === 3
  const isFinanceOfficer = isPresident || isTreasurer
  const isCollector = session.role === 4
  const isResidence = session.role === 5

  const qualityReport = isSecretary
    ? scanHouseholdDataQuality(activeResidences)
    : null
  const ownerCount = activeResidences.filter(
    (r) => r.ownership === "Owner"
  ).length
  const tenantCount = activeResidences.filter(
    (r) => r.ownership === "Tenant"
  ).length
  const nonOccupantCount = activeResidences.filter(
    (r) => r.ownership === "Non-Occupant"
  ).length
  const recentHouseholdLogs = isSecretary
    ? activeResidences
        .flatMap((res) =>
          (res.logs ?? []).map((log) => ({
            ...log,
            householdName: res.name,
            registration_no: res.registration_no,
          }))
        )
        .sort((a, b) => (b.created_at ?? 0) - (a.created_at ?? 0))
        .slice(0, 12)
    : []

  const displayedPayments = isResidence
    ? residentPayments
    : allPayments.slice(0, 15)

  // Monthly payment aggregation for Root & Admin charts
  const currentManilaYear = new Date()
    .toLocaleDateString("en-CA", { timeZone: "Asia/Manila" })
    .slice(0, 4)

  const monthlyMap = new Map<string, MonthlyPaymentPoint[]>()
  const ensureYearBuckets = (year: string) => {
    let buckets = monthlyMap.get(year)
    if (!buckets) {
      buckets = MONTH_NAMES.map((monthFull) => ({
        month: monthFull.slice(0, 3),
        monthFull,
        paid: 0,
        pending: 0,
        count: 0,
      }))
      monthlyMap.set(year, buckets)
    }
    return buckets
  }

  ensureYearBuckets(currentManilaYear)

  for (const payment of allPayments) {
    const ym = extractPaymentYearMonth(payment.paid_at, payment.created_at)
    if (!ym) continue
    const buckets = ensureYearBuckets(ym.year)
    const bucket = buckets[ym.monthIndex]
    const amount = Number(payment.amount) || 0
    if (payment.status === "Paid" || payment.status === "Partially Paid") {
      bucket.paid += amount
    } else if (payment.status === "Pending") {
      bucket.pending += amount
    }
    if (payment.status !== "Declined") {
      bucket.count += 1
    }
  }

  const availableYears = Array.from(monthlyMap.keys()).sort((a, b) =>
    b.localeCompare(a)
  )
  const monthlyByYear: Record<string, MonthlyPaymentPoint[]> =
    Object.fromEntries(monthlyMap.entries())
  const currentYearHasPayments = (monthlyByYear[currentManilaYear] ?? []).some(
    (point) => point.count > 0
  )
  const latestYearWithPayments =
    availableYears.find((year) =>
      (monthlyByYear[year] ?? []).some((point) => point.count > 0)
    ) ?? currentManilaYear
  const defaultChartYear = currentYearHasPayments
    ? currentManilaYear
    : latestYearWithPayments

  // Residence Paid vs Overdue breakdown for Pie Chart & Monthly Summary Cards
  const currentBillingMonth = currentBillingMonthLabel()
  let paidResidencesCount = 0
  let overdueResidencesCount = 0
  let unpaidCurrentResidencesCount = 0
  let paidThisMonthCount = 0
  let overdueThisMonthCount = 0
  let notPaidThisMonthCount = 0
  let goodStandingCount = 0
  let lateStandingCount = 0
  let delinquentStandingCount = 0
  let exemptStandingCount = 0

  for (const res of activeResidences) {
    const dues = summarizeResidenceDues(res.payments ?? [], currentBillingMonth)
    const standingEval = evaluateHouseholdStanding(res, currentBillingMonth)

    if (standingEval.standing === "Offset / Exempt") {
      exemptStandingCount += 1
      goodStandingCount += 1
    } else if (standingEval.standing === "Good Standing (Q)") {
      goodStandingCount += 1
    } else if (standingEval.standing === "Late") {
      lateStandingCount += 1
    } else {
      delinquentStandingCount += 1
    }

    if (dues.current_month_paid || res.dues_exempt) {
      paidThisMonthCount += 1
    } else {
      notPaidThisMonthCount += 1
    }
    if (dues.overdue_months.length > 0 && !res.dues_exempt) {
      overdueThisMonthCount += 1
    }

    const { status } = effectiveCollectorStatus(res.collector_status, dues)
    if (status === "Paid" || res.dues_exempt) {
      paidResidencesCount += 1
    } else if (status === "Overdue" || dues.overdue_months.length > 0) {
      overdueResidencesCount += 1
    } else {
      unpaidCurrentResidencesCount += 1
    }
  }

  const totalNeedToPayThisMonth = activeResidences.length
  const totalMonthlyExpenses = hoaExpenses.reduce(
    (sum, item) => sum + item.amount,
    0
  )
  const currentMonthIdx = MONTH_NAMES.findIndex((m) =>
    currentBillingMonth.startsWith(m)
  )
  const currentMonthCollected =
    currentMonthIdx >= 0
      ? (monthlyByYear[defaultChartYear]?.[currentMonthIdx]?.paid ?? 0)
      : 0
  const targetCollectionPct = Math.min(
    100,
    Math.round((currentMonthCollected / HOA_TARGET_MONTHLY_COLLECTION) * 100)
  )
  const expenseCoveragePct =
    totalMonthlyExpenses > 0
      ? Math.min(
          100,
          Math.round((currentMonthCollected / totalMonthlyExpenses) * 100)
        )
      : 100
  const myStanding = myResidence
    ? evaluateHouseholdStanding(myResidence, currentBillingMonth)
    : null

  const residenceStatusSlices: ResidenceStatusSlice[] = [
    {
      key: "paid",
      label: "Paid",
      count: paidResidencesCount,
      fill: "var(--color-paid)",
    },
    {
      key: "overdue",
      label: "Overdue",
      count: overdueResidencesCount,
      fill: "var(--color-overdue)",
    },
    {
      key: "unpaid",
      label: "Unpaid (Current)",
      count: unpaidCurrentResidencesCount,
      fill: "var(--color-unpaid)",
    },
  ]

  return (
    <div className="flex w-full max-w-[1200px] flex-1 flex-col gap-6 p-4 sm:p-6">
      {/* Header Banner */}
      <UserBanner
        name={session.name}
        role={session.role}
        roleLabel={session.roleLabel}
        totalAnnouncements={activeAnnouncements.length}
        pendingPaymentsCount={totalPendingCount}
        unpaidCount={unpaidResidencesCount}
      />

      {/* SECRETARY DASHBOARD: HOUSEHOLD MASTERLIST, DATA QUALITY, ANNOUNCEMENTS & CHANGE HISTORY */}
      {isSecretary && qualityReport ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  Registered Households
                </CardTitle>
                <CardAction>
                  <House className="size-4 text-primary" />
                </CardAction>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">
                  {qualityReport.totalRecords}
                </p>
                <CardDescription className="mt-1 text-xs">
                  {ownerCount} Owners · {tenantCount} Tenants ·{" "}
                  {nonOccupantCount} Non-Occupants
                </CardDescription>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  Data Quality Score
                </CardTitle>
                <CardAction>
                  <CheckCircle2 className="size-4 text-primary" />
                </CardAction>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-primary">
                  {qualityReport.qualityScore}%
                </p>
                <CardDescription className="mt-1 text-xs">
                  {qualityReport.cleanRecords} of {qualityReport.totalRecords}{" "}
                  records complete &amp; standardized
                </CardDescription>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  AI Duplicate Alerts
                </CardTitle>
                <CardAction>
                  <Sparkles className="size-4 text-primary" />
                </CardAction>
              </CardHeader>
              <CardContent>
                <p
                  className={`text-2xl font-bold ${
                    qualityReport.duplicatePairs.length > 0
                      ? "text-destructive"
                      : "text-primary"
                  }`}
                >
                  {qualityReport.duplicatePairs.length}
                </p>
                <CardDescription className="mt-1 text-xs">
                  Suspected duplicate household pairs
                </CardDescription>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  Incomplete Records
                </CardTitle>
                <CardAction>
                  <AlertTriangle className="size-4 text-amber-600" />
                </CardAction>
              </CardHeader>
              <CardContent>
                <p
                  className={`text-2xl font-bold ${
                    qualityReport.incompleteRecords.length > 0
                      ? "text-amber-600"
                      : "text-primary"
                  }`}
                >
                  {qualityReport.incompleteRecords.length}
                </p>
                <CardDescription className="mt-1 text-xs">
                  Missing Street, Block/Lot, or House #
                </CardDescription>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-sm font-semibold">
                      Household Standing &amp; Record Controls
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Secretary scope: masterlist validation, archive recovery,
                      and 1-account-per-household provisioning
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-lg border bg-muted/20 p-3">
                    <p className="text-[11px] text-muted-foreground">
                      Good Standing
                    </p>
                    <p className="mt-1 text-xl font-bold text-primary">
                      {goodStandingCount}
                    </p>
                  </div>
                  <div className="rounded-lg border bg-muted/20 p-3">
                    <p className="text-[11px] text-muted-foreground">Late</p>
                    <p className="mt-1 text-xl font-bold">
                      {lateStandingCount}
                    </p>
                  </div>
                  <div className="rounded-lg border bg-muted/20 p-3">
                    <p className="text-[11px] text-muted-foreground">
                      Delinquent
                    </p>
                    <p className="mt-1 text-xl font-bold text-destructive">
                      {delinquentStandingCount}
                    </p>
                  </div>
                  <div className="rounded-lg border bg-muted/20 p-3">
                    <p className="text-[11px] text-muted-foreground">Exempt</p>
                    <p className="mt-1 text-xl font-bold">
                      {exemptStandingCount}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <Button asChild size="sm">
                    <Link href="/residence">Open Household Masterlist</Link>
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <Link href="/accounts">Provision Homeowner Account</Link>
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <Link href="/archive-residence">Archived Households</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-sm font-semibold">
                      Centralized HOA Announcements
                    </CardTitle>
                    <CardDescription className="text-xs">
                      {activeAnnouncements.length} published notice
                      {activeAnnouncements.length === 1 ? "" : "s"} visible to
                      homeowners &amp; collectors
                    </CardDescription>
                  </div>
                  <Button asChild size="xs" variant="outline">
                    <Link href="/announcements">Manage</Link>
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {activeAnnouncements.length === 0 ? (
                  <p className="rounded-lg border border-dashed p-5 text-center text-xs text-muted-foreground">
                    No active HOA announcements published yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {activeAnnouncements.slice(0, 4).map((a) => (
                      <div
                        key={a.id}
                        className="rounded-lg border bg-muted/20 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-foreground">
                            {a.title}
                          </span>
                          <Badge variant="secondary" className="text-[10px]">
                            {a.category}
                          </Badge>
                        </div>
                        <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">
                          {a.content}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <section className="rounded-xl border border-border/80 bg-card p-4 shadow-xs sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex size-7 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <History className="size-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-foreground">
                    Recent Household Change History
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Latest masterlist edits, validations, and updates across the
                    village
                  </p>
                </div>
              </div>
              <Button asChild variant="ghost" size="xs">
                <Link href="/reports" className="gap-1 text-xs">
                  Full Audit Trail
                  <ArrowRight className="size-3.5" />
                </Link>
              </Button>
            </div>
            {recentHouseholdLogs.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No recent household change logs yet.
              </p>
            ) : (
              <div className="mt-3 divide-y text-xs">
                {recentHouseholdLogs.map((log) => (
                  <div
                    key={`${log.registration_no}-${log.id}`}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline" className="text-[10px]">
                          {log.action}
                        </Badge>
                        <span className="font-semibold">
                          {log.householdName}
                        </span>
                        <span className="font-mono text-[10px] text-muted-foreground">
                          ({log.registration_no})
                        </span>
                      </div>
                      <p className="text-muted-foreground">{log.details}</p>
                    </div>
                    <div className="text-right text-[11px] text-muted-foreground">
                      <p className="font-medium text-foreground">
                        {log.actor_name}
                      </p>
                      <p>
                        {log.created_at
                          ? new Date(log.created_at).toLocaleString("en-PH", {
                              timeZone: "Asia/Manila",
                              dateStyle: "medium",
                              timeStyle: "short",
                            })
                          : "—"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      ) : null}

      {/* MONTHLY DUES 4 SUMMARY CARDS (PRESIDENT, TREASURER, COLLECTOR, HOMEOWNER) */}
      {!isSecretary ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              Need to Pay This Month
            </CardTitle>
            <CardAction>
              <Users className="size-4 text-primary" />
            </CardAction>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{totalNeedToPayThisMonth}</p>
            <CardDescription className="mt-1 text-xs">
              Total residents billed for {currentBillingMonth}
            </CardDescription>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              Paid This Month
            </CardTitle>
            <CardAction>
              <CheckCircle2 className="size-4 text-primary" />
            </CardAction>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-primary">
              {paidThisMonthCount}
            </p>
            <CardDescription className="mt-1 text-xs">
              Residents paid for {currentBillingMonth}
            </CardDescription>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              Overdue This Month
            </CardTitle>
            <CardAction>
              <AlertTriangle className="size-4 text-destructive" />
            </CardAction>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-destructive">
              {overdueThisMonthCount}
            </p>
            <CardDescription className="mt-1 text-xs">
              Residents with unpaid past-due months
            </CardDescription>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              Not Paid This Month
            </CardTitle>
            <CardAction>
              <XCircle className="size-4 text-destructive" />
            </CardAction>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-destructive">
              {notPaidThisMonthCount}
            </p>
            <CardDescription className="mt-1 text-xs">
              Residents unpaid for {currentBillingMonth}
            </CardDescription>
          </CardContent>
        </Card>
      </div>
      ) : null}

      {/* PRESIDENT & TREASURER STANDING + COLLECTION VS TARGET & EXPENSES */}
      {isFinanceOfficer ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-semibold">
                Household Standing Breakdown
              </CardTitle>
              <CardDescription className="text-xs">
                Auto-computed standing (no monetary fine/interest per HOA rules)
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border bg-muted/20 p-3">
                <p className="text-[11px] text-muted-foreground">
                  Good Standing (Q)
                </p>
                <p className="mt-1 text-xl font-bold text-primary">
                  {goodStandingCount}
                </p>
              </div>
              <div className="rounded-lg border bg-muted/20 p-3">
                <p className="text-[11px] text-muted-foreground">Late</p>
                <p className="mt-1 text-xl font-bold">{lateStandingCount}</p>
              </div>
              <div className="rounded-lg border bg-muted/20 p-3">
                <p className="text-[11px] text-muted-foreground">Delinquent</p>
                <p className="mt-1 text-xl font-bold text-destructive">
                  {delinquentStandingCount}
                </p>
              </div>
              <div className="rounded-lg border bg-muted/20 p-3">
                <p className="text-[11px] text-muted-foreground">
                  Offset / Exempt
                </p>
                <p className="mt-1 text-xl font-bold">{exemptStandingCount}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-sm font-semibold">
                    Collection vs. Target &amp; Monthly Expenses
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Target: PHP{" "}
                    {HOA_TARGET_MONTHLY_COLLECTION.toLocaleString("en-PH")}/mo (
                    {HOA_TARGET_HOUSEHOLDS.toLocaleString()} lots) · Expenses:
                    PHP {totalMonthlyExpenses.toLocaleString("en-PH")}/mo
                  </CardDescription>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button asChild size="xs" variant="outline">
                    <Link href="/expenses">Expenses</Link>
                  </Button>
                  <Button asChild size="xs" variant="default">
                    <Link href="/reports">Full Report</Link>
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">
                    Current Month vs. Target ({targetCollectionPct}%)
                  </span>
                  <span className="font-mono font-semibold">
                    PHP {currentMonthCollected.toLocaleString("en-PH")} /{" "}
                    {HOA_TARGET_MONTHLY_COLLECTION.toLocaleString("en-PH")}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${targetCollectionPct}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">
                    Collection vs. Operating Expenses ({expenseCoveragePct}%)
                  </span>
                  <span className="font-mono font-semibold">
                    PHP {currentMonthCollected.toLocaleString("en-PH")} /{" "}
                    {totalMonthlyExpenses.toLocaleString("en-PH")}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${expenseCoveragePct}%` }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* EXECUTIVE SUMMARY CARDS (PRESIDENT = FULL ACCOUNTS + FINANCIALS; TREASURER = FINANCIALS ONLY) */}
      {isFinanceOfficer ? (
        <div
          className={`grid gap-3 ${isPresident ? "md:grid-cols-2" : "md:grid-cols-1"}`}
        >
          {/* Top row: People / Accounts (President Executive Oversight Only) */}
          {isPresident ? (
          <div className="grid gap-3">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-xl border border-border/80 bg-card p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                    HOA Officers
                  </p>
                  <ShieldCheck className="size-4 text-primary" />
                </div>
                <p className="mt-2 text-2xl font-bold text-foreground">
                  {totalAdmin}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Secretary &amp; Treasurer accounts
                </p>
              </div>

              <div className="rounded-xl border border-border/80 bg-card p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                    Collectors
                  </p>
                  <UserCheck className="size-4 text-blue-600" />
                </div>
                <p className="mt-2 text-2xl font-bold text-foreground">
                  {totalCollector}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Authorized field collectors
                </p>
              </div>

              <div className="rounded-xl border border-border/80 bg-card p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                    Households
                  </p>
                  <Building2 className="size-4 text-indigo-600" />
                </div>
                <p className="mt-2 text-2xl font-bold text-foreground">
                  {totalResidence}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Registered households
                </p>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-xl border bg-primary p-4 text-primary-foreground shadow-xs">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold tracking-wider uppercase opacity-90">
                    Total Active
                  </p>
                  <CheckCircle2 className="size-4" />
                </div>
                <p className="mt-2 text-2xl font-bold">{totalActive}</p>
                <p className="mt-0.5 text-xs opacity-90">
                  {activeResidencesCount} Residences • {activeAccountsCount}{" "}
                  Accounts
                </p>
              </div>

              <div className="rounded-xl border bg-destructive p-4 text-destructive-foreground shadow-xs">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold tracking-wider uppercase opacity-90">
                    Total Not Active
                  </p>
                  <XCircle className="size-4" />
                </div>
                <p className="mt-2 text-2xl font-bold">{totalNotActive}</p>
                <p className="mt-0.5 text-xs opacity-90">
                  {inactiveResidencesCount} Residences • {inactiveAccountsCount}{" "}
                  Accounts
                </p>
              </div>
            </div>
          </div>
          ) : null}
          {/* Dues & Remittance Summary Cards: Total Paid & Total Pending */}
          <div
            className={`grid gap-3 ${isTreasurer ? "sm:grid-cols-2" : ""}`}
          >
            <div className="rounded-xl border bg-card p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
                    <CheckCircle2 className="size-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold tracking-wider uppercase">
                      Total Paid Dues
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {totalPaidCount} verified payment transaction
                      {totalPaidCount === 1 ? "" : "s"}
                    </p>
                  </div>
                </div>
                <Badge className="bg-emerald-600 text-white hover:bg-emerald-600">
                  Paid
                </Badge>
              </div>
              <div className="mt-3 flex items-baseline justify-between pt-2">
                <span className="text-xs text-muted-foreground">
                  Total Collected
                </span>
                <span className="font-mono text-2xl font-extrabold text-foreground">
                  PHP{" "}
                  {totalPaidAmount.toLocaleString("en-PH", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-amber-300/80 bg-amber-50/50 p-4 shadow-xs dark:border-amber-900/60 dark:bg-amber-950/20">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex size-8 items-center justify-center rounded-lg bg-amber-500 text-white">
                    <Clock className="size-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold tracking-wider text-amber-900 uppercase dark:text-amber-300">
                      Total Pending Dues
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {totalPendingCount} awaiting Treasurer verification
                    </p>
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className="border-amber-400 bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200"
                >
                  Pending
                </Badge>
              </div>
              <div className="mt-3 flex items-baseline justify-between border-t border-amber-200/60 pt-2 dark:border-amber-900/40">
                <span className="text-xs text-muted-foreground">
                  Pending Approval
                </span>
                <span className="font-mono text-2xl font-extrabold text-amber-700 dark:text-amber-300">
                  PHP{" "}
                  {totalPendingAmount.toLocaleString("en-PH", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* PRESIDENT & TREASURER ANALYTICS: PAYMENT PER MONTH, PAID/OVERDUE PIE CHART & LATEST PAYMENTS */}
      {isFinanceOfficer ? (
        <>
          <AdminDashboardAnalytics
            monthlyByYear={monthlyByYear}
            availableYears={availableYears}
            defaultYear={defaultChartYear}
            residenceStatusSlices={residenceStatusSlices}
            totalResidences={activeResidences.length}
            currentBillingMonth={currentBillingMonth}
          />

          <DelinquencyRiskAnalytics
            residences={activeResidences}
            monthlyPoints={monthlyByYear[defaultChartYear] ?? []}
            currentMonth={currentBillingMonth}
          />

          <section className="flex flex-col rounded-xl border border-border/80 bg-card p-4 shadow-xs sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex size-7 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <CreditCard className="size-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-foreground">
                    Latest Payment
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Recent collection records and official receipt entries
                  </p>
                </div>
              </div>

              <Button asChild variant="ghost" size="xs">
                <Link href="/payment-record" className="gap-1 text-xs">
                  View all
                  <ArrowRight className="size-3.5" />
                </Link>
              </Button>
            </div>

            {displayedPayments.length === 0 ? (
              <div className="my-4 rounded-xl border border-dashed border-border/70 p-8 text-center text-sm text-muted-foreground">
                No payment records found yet.
              </div>
            ) : (
              <ScrollArea className="h-[420px] pt-3 pr-3">
                <div className="grid gap-3 md:grid-cols-3">
                  {displayedPayments.map((item) => {
                    const period = item.applicable_period || ""
                    const isPaid = item.status === "Paid"

                    return (
                      <div
                        key={`latest-${item.residence.id}-${item.id}`}
                        className="rounded-xl border bg-muted p-4"
                      >
                        <div className="flex flex-col items-start justify-between gap-2">
                          <div className="space-y-0.5">
                            <h4 className="flex items-center gap-1.5 text-sm font-semibold text-foreground capitalize">
                              <DisplayValue value={item.residence.name} />
                            </h4>
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <MapPin className="size-3 shrink-0 text-muted-foreground" />
                              <span>
                                {[
                                  item.residence.house_number
                                    ? `#${item.residence.house_number}`
                                    : "",
                                  item.residence.street,
                                  item.residence.blk
                                    ? `Blk ${item.residence.blk}`
                                    : "",
                                  item.residence.lot
                                    ? `Lot ${item.residence.lot}`
                                    : "",
                                ]
                                  .filter(Boolean)
                                  .join(", ") || "United Homeowners"}
                              </span>
                            </div>
                          </div>

                          <div className="items-center justify-center flex items-center gap-2">
                            <div className="font-mono text-lg font-bold text-foreground">
                              PHP{" "}
                              {Number(item.amount || 0).toLocaleString(
                                "en-PH",
                                {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                }
                              )}
                            </div>
                            <div className="flex items-center justify-start gap-1.5">
                              {isPaid ? (
                                <Badge className="gap-1 bg-emerald-600 text-[10px] text-white hover:bg-emerald-600">
                                  <CheckCircle2 className="size-3" />
                                  Paid
                                </Badge>
                              ) : (
                                <Badge
                                  variant="outline"
                                  className="gap-1 border-amber-300 bg-amber-50 text-[10px] text-amber-800 dark:bg-amber-950/60 dark:text-amber-200"
                                >
                                  <Clock className="size-3" />
                                  Pending
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-2 text-[11px] text-muted-foreground">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded bg-muted py-0.5 font-mono text-xs font-medium text-muted-foreground">
                              OR No. {item.reference_no}
                            </span>
                            {period ? (
                              <Badge
                                variant="secondary"
                                className="border-border text-xs font-normal"
                              >
                                Period: {period}
                              </Badge>
                            ) : null}
                          </div>

                          <div className="flex items-center gap-3">
                            <span className="flex items-center gap-1">
                              <Calendar className="size-3" />
                              {formatRemittanceDateStr(
                                item.paid_at,
                                item.created_at
                              )}
                            </span>
                            {item.added_by ? (
                              <span className="hidden sm:inline-block">
                                Created by:{" "}
                                <span className="text-foreground">
                                  {item.added_by}
                                </span>
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </ScrollArea>
            )}
          </section>
        </>
      ) : null}

      {/* COLLECTOR SUMMARY CARDS */}
      {isCollector ? (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-red-200/80 bg-red-50/40 p-4 dark:border-red-900/50 dark:bg-red-950/20">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold tracking-wider text-red-700 uppercase dark:text-red-300">
                Unpaid Households
              </p>
              <XCircle className="size-4 text-red-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-red-700 dark:text-red-300">
              {unpaidResidencesCount}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Households with unpaid dues
            </p>
          </div>

          <div className="rounded-xl border border-amber-200/80 bg-amber-50/40 p-4 dark:border-amber-900/50 dark:bg-amber-950/20">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold tracking-wider text-amber-800 uppercase dark:text-amber-300">
                Pending Verification
              </p>
              <Clock className="size-4 text-amber-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-amber-700 dark:text-amber-300">
              {totalPendingCount}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Collections awaiting Treasurer approval
            </p>
          </div>

          <div className="rounded-xl border border-border/80 bg-card p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Quick Actions
              </p>
              <CreditCard className="size-4 text-primary" />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button asChild size="sm">
                <Link href="/collector-payments">Record Collection</Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link href="/reports">Daily Summary</Link>
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* RESIDENCE HOUSEHOLD BANNER */}
      {isResidence && myResidence && myStanding ? (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                My Household Record
              </p>
              <h2 className="text-lg font-semibold text-foreground">
                {myResidence.name}{" "}
                <span className="font-mono text-xs font-normal text-muted-foreground">
                  (DHSUD-NCR: {myResidence.registration_no})
                </span>
              </h2>
              <p className="text-xs text-muted-foreground">
                {[
                  myResidence.house_number
                    ? `#${myResidence.house_number}`
                    : "",
                  myResidence.street,
                  myResidence.blk ? `Blk ${myResidence.blk}` : "",
                  myResidence.lot ? `Lot ${myResidence.lot}` : "",
                  myResidence.subdivision,
                ]
                  .filter(Boolean)
                  .join(", ")}
                {myResidence.sticker_number
                  ? ` · Gate Sticker #${myResidence.sticker_number}`
                  : ""}
              </p>
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <Badge variant={myStanding.badgeVariant}>
                  {myStanding.standing}
                </Badge>
                <Badge variant={myStanding.voting ? "secondary" : "destructive"}>
                  Voting: {myStanding.voting ? "Yes" : "No"}
                </Badge>
                <Badge
                  variant={myStanding.candidacy ? "secondary" : "destructive"}
                >
                  Candidacy: {myStanding.candidacy ? "Yes" : "No"}
                </Badge>
                <Badge
                  variant={
                    myStanding.facilityUse === "Eligible"
                      ? "secondary"
                      : "destructive"
                  }
                >
                  Facility Use: {myStanding.facilityUse}
                </Badge>
              </div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <StatementOfAccountButton
                residence={myResidence}
                variant="default"
              />
              <span className="font-mono text-base font-bold text-foreground">
                Total Paid: PHP{" "}
                {(myResidence.payments ?? [])
                  .filter((p) => p.status === "Paid")
                  .reduce((sum, p) => sum + (p.amount || 0), 0)
                  .toLocaleString("en-PH", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
              </span>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* RESIDENCE TRANSPARENCY: WHERE YOUR PHP 150 MONTHLY DUES GO (READ-ONLY) */}
      {isResidence ? (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-sm font-semibold">
                  HOA Monthly Operating Expenses — Transparency Report
                </CardTitle>
                <CardDescription className="text-xs">
                  Read-only breakdown of how UHVHAI allocates monthly PHP 150
                  homeowner dues.
                </CardDescription>
              </div>
              <Badge variant="secondary" className="font-mono">
                Total: PHP{" "}
                {totalMonthlyExpenses.toLocaleString("en-PH", {
                  minimumFractionDigits: 2,
                })}
                /mo
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {hoaExpenses.map((exp) => (
              <div
                key={exp.id}
                className="flex flex-col justify-between rounded-lg border bg-muted/20 p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground">
                    {exp.category}
                  </span>
                  <span className="font-mono text-xs font-bold text-primary">
                    PHP {exp.amount.toLocaleString("en-PH")}
                  </span>
                </div>
                {exp.description ? (
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {exp.description}
                  </p>
                ) : null}
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {/* 2-COLUMN SECTION: ANNOUNCEMENTS (SCROLLAREA) & PAYMENT CARD LIST (RESIDENCE DASHBOARD) */}
      <div className={isResidence ? "grid gap-6 lg:grid-cols-2" : "hidden"}>
        {/* LATEST ANNOUNCEMENTS WITH SCROLLAREA */}
        <section className="flex flex-col rounded-xl border border-border/80 bg-card p-4 shadow-xs sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
            <div className="flex items-center gap-2">
              <div className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Megaphone className="size-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Latest Announcements
                </h2>
                <p className="text-xs text-muted-foreground">
                  Community advisories, meeting notices, and dues reminders
                </p>
              </div>
            </div>

            {isPresident || isSecretary ? (
              <Button asChild variant="ghost" size="xs">
                <Link href="/announcements" className="gap-1 text-xs">
                  View all
                  <ArrowRight className="size-3.5" />
                </Link>
              </Button>
            ) : null}
          </div>

          {activeAnnouncements.length === 0 ? (
            <div className="my-auto rounded-xl border border-dashed border-border/70 p-8 text-center text-sm text-muted-foreground">
              No active community announcements at the moment.
            </div>
          ) : (
            <ScrollArea className="h-[460px] pt-3 pr-3">
              <div className="space-y-3">
                {activeAnnouncements.map((announcement) => (
                  <div
                    key={announcement.id}
                    className="flex flex-col justify-between rounded-xl border border-border/70 bg-muted/20 p-4 transition-all hover:border-border hover:bg-muted/40"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge
                          variant={
                            announcement.category === "Urgent"
                              ? "destructive"
                              : "secondary"
                          }
                          className="text-[11px]"
                        >
                          {announcement.category}
                        </Badge>
                        <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                          <Calendar className="size-3" />
                          {new Date(announcement.created_at).toLocaleDateString(
                            "en-PH",
                            {
                              timeZone: "Asia/Manila",
                              month: "short",
                              day: "2-digit",
                              year: "numeric",
                            }
                          )}
                        </span>
                      </div>
                      <h3 className="text-sm leading-snug font-semibold text-foreground">
                        {announcement.title}
                      </h3>
                      <p className="line-clamp-4 text-xs leading-relaxed whitespace-pre-wrap text-muted-foreground">
                        {announcement.content}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-border/50 pt-2 text-[11px] text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <User className="size-3 text-primary" />
                        Posted by:{" "}
                        <span className="font-medium text-foreground">
                          {announcement.author_name}
                        </span>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </section>

        {/* LATEST PAYMENT RECORDS: CARD LIST WITH SCROLLAREA */}
        <section className="flex flex-col rounded-xl border border-border/80 bg-card p-4 shadow-xs sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
            <div className="flex items-center gap-2">
              <div className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <CreditCard className="size-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  {isResidence
                    ? "My Payment Records"
                    : "Latest Payment Records"}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {isResidence
                    ? "Recent monthly dues recorded for your household"
                    : "Recent collection records and official receipt entries"}
                </p>
              </div>
            </div>

            {!isResidence ? (
              <Button asChild variant="ghost" size="xs">
                <Link
                  href={isCollector ? "/collector-payments" : "/payment-record"}
                  className="gap-1 text-xs"
                >
                  {isCollector ? "Collector List" : "View all"}
                  <ArrowRight className="size-3.5" />
                </Link>
              </Button>
            ) : null}
          </div>

          {displayedPayments.length === 0 ? (
            <div className="my-auto rounded-xl border border-dashed border-border/70 p-8 text-center text-sm text-muted-foreground">
              No payment records found yet.
            </div>
          ) : (
            <ScrollArea className="h-[460px] pt-3 pr-3">
              <div className="space-y-3">
                {displayedPayments.map((item) => {
                  const period = item.applicable_period || ""
                  const isPaid = item.status === "Paid"

                  return (
                    <div
                      key={`${item.residence.id}-${item.id}`}
                      className="rounded-xl border border-border/70 bg-muted/20 p-4 transition-all"
                    >
                      {/* Top Row: Resident Name, OR Badge & Status */}
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-0.5">
                          <h4 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                            <DisplayValue value={item.residence.name} />
                          </h4>
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <MapPin className="size-3 shrink-0 text-primary" />
                            <span>
                              {[
                                item.residence.house_number
                                  ? `#${item.residence.house_number}`
                                  : "",
                                item.residence.street,
                                item.residence.blk
                                  ? `Blk ${item.residence.blk}`
                                  : "",
                                item.residence.lot
                                  ? `Lot ${item.residence.lot}`
                                  : "",
                              ]
                                .filter(Boolean)
                                .join(", ") || "United Homeowners"}
                            </span>
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="font-mono text-base font-bold text-foreground">
                            PHP{" "}
                            {Number(item.amount || 0).toLocaleString("en-PH", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </div>
                          <div className="mt-1 flex items-center justify-end gap-1.5">
                            {isPaid ? (
                              <Badge className="gap-1 bg-emerald-600 text-[10px] text-white hover:bg-emerald-600">
                                <CheckCircle2 className="size-3" />
                                Paid
                              </Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="gap-1 border-amber-300 bg-amber-50 text-[10px] text-amber-800 dark:bg-amber-950/60 dark:text-amber-200"
                              >
                                <Clock className="size-3" />
                                Pending
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Bottom Info Bar: OR#, Date, Applicable Period, Prepared By */}
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-2 text-[11px] text-muted-foreground">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-muted px-2 py-0.5 font-mono font-medium text-foreground">
                            OR #{item.reference_no}
                          </span>
                          {period ? (
                            <Badge
                              variant="outline"
                              className="border-border text-[10px] font-normal"
                            >
                              Period: {period}
                            </Badge>
                          ) : null}
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="flex items-center gap-1">
                            <Calendar className="size-3" />
                            {formatRemittanceDateStr(
                              item.paid_at,
                              item.created_at
                            )}
                          </span>
                          {item.added_by ? (
                            <span className="hidden sm:inline-block">
                              By:{" "}
                              <span className="text-foreground">
                                {item.added_by}
                              </span>
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </ScrollArea>
          )}
        </section>
      </div>
    </div>
  )
}
