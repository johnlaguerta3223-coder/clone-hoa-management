import Link from "next/link"
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  Megaphone,
  ShieldCheck,
  UserCheck,
  Users,
  XCircle,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DisplayValue } from "@/components/ui/display-value"
import { requirePageAccess } from "@/lib/session"
import { loadWorkspace } from "@/lib/workspace-data"
import type { ResidencePaymentRecord, ResidenceRecord } from "@/lib/workspace"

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
  const data = await loadWorkspace(session)

  const activeResidences = data.residences.filter(
    (item) => item.is_deleted === 0
  )
  const activeAnnouncements = data.announcements.filter(
    (item) => item.active && item.is_deleted === 0
  )

  const totalAdmin = data.people.filter((p) => p.role === 2).length
  const totalCollector = data.people.filter((p) => p.role === 3).length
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

  // Match residence record for role === 4 (Residence user)
  const myResidence =
    session.role === 4
      ? activeResidences.find(
          (r) =>
            r.account_id === session.userId ||
            (r.email &&
              session.email &&
              r.email.toLowerCase() === session.email.toLowerCase()) ||
            r.name.toLowerCase() === session.name.toLowerCase()
        ) ?? null
      : null

  const residentPayments: DashboardPaymentItem[] = myResidence
    ? (myResidence.payments ?? [])
        .map((payment) => ({
          ...payment,
          residence: myResidence,
        }))
        .sort((a, b) => (b.created_at ?? 0) - (a.created_at ?? 0))
    : allPayments.slice(0, 10)

  const unpaidResidencesCount = activeResidences.filter(
    (res) => !(res.payments ?? []).some((p) => p.status === "Paid")
  ).length
  const pendingApprovalCount = allPayments.filter(
    (p) => p.status === "Pending"
  ).length

  const isRootOrAdmin = session.role === 1 || session.role === 2
  const isCollector = session.role === 3
  const isResidence = session.role === 4

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="border-l-4 border-primary pl-4">
          <Badge className="text-xs">{session.roleLabel}</Badge>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-accent-foreground">
            Welcome, {session.name}
          </h1>
          <p className="text-xs text-muted-foreground">
            United Homeowners of Vista Verde Executive Village Association Inc.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isRootOrAdmin ? (
            <>
              <Button asChild size="sm" variant="outline">
                <Link href="/announcements">
                  <Megaphone className="mr-1.5 size-4" />
                  Manage Announcements
                </Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/payment-record">
                  <CreditCard className="mr-1.5 size-4" />
                  Payment Records
                </Link>
              </Button>
            </>
          ) : null}
          {isCollector ? (
            <Button asChild size="sm">
              <Link href="/collector-payments">
                <CreditCard className="mr-1.5 size-4" />
                Collector Payment List
              </Link>
            </Button>
          ) : null}
        </div>
      </div>

      {/* ROOT & ADMIN SUMMARY CARDS */}
      {isRootOrAdmin ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-xl border border-border/80 bg-card p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Total Admin
              </p>
              <ShieldCheck className="size-4 text-primary" />
            </div>
            <p className="mt-2 text-2xl font-bold text-foreground">
              {totalAdmin}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Administrator accounts
            </p>
          </div>

          <div className="rounded-xl border border-border/80 bg-card p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Total Collector
              </p>
              <UserCheck className="size-4 text-blue-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-foreground">
              {totalCollector}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Authorized dues collectors
            </p>
          </div>

          <div className="rounded-xl border border-border/80 bg-card p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Total Residence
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

          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
                Total Active
              </p>
              <CheckCircle2 className="size-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-emerald-700">
              {totalActive}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {activeResidencesCount} Residences • {activeAccountsCount} Accounts
            </p>
          </div>

          <div className="rounded-xl border border-amber-200/80 bg-amber-50/40 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-800">
                Total Not Active
              </p>
              <XCircle className="size-4 text-amber-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-amber-700">
              {totalNotActive}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {inactiveResidencesCount} Residences • {inactiveAccountsCount}{" "}
              Accounts
            </p>
          </div>
        </div>
      ) : null}

      {/* COLLECTOR SUMMARY CARDS */}
      {isCollector ? (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-red-200/80 bg-red-50/40 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-red-700">
                Unpaid Residences
              </p>
              <XCircle className="size-4 text-red-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-red-700">
              {unpaidResidencesCount}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Residences with no paid dues record
            </p>
          </div>

          <div className="rounded-xl border border-amber-200/80 bg-amber-50/40 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-800">
                Pending Approval
              </p>
              <Clock className="size-4 text-amber-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-amber-700">
              {pendingApprovalCount}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Payments awaiting Admin verification
            </p>
          </div>

          <div className="rounded-xl border border-border/80 bg-card p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Total Residence
              </p>
              <Users className="size-4 text-primary" />
            </div>
            <p className="mt-2 text-2xl font-bold text-foreground">
              {totalResidence}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Active registered households
            </p>
          </div>
        </div>
      ) : null}

      {/* RESIDENCE HOUSEHOLD BANNER */}
      {isResidence && myResidence ? (
        <div className="rounded-xl border border-border/80 bg-muted/20 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                My Household Record
              </p>
              <h2 className="mt-0.5 text-lg font-semibold text-foreground">
                {myResidence.name}{" "}
                <span className="font-mono text-xs font-normal text-muted-foreground">
                  ({myResidence.registration_no})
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
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={myResidence.active ? "default" : "outline"}>
                {myResidence.active ? "Active Member" : "Inactive"}
              </Badge>
              <Badge variant="secondary">
                Total Paid: ₱
                {(myResidence.payments ?? [])
                  .filter((p) => p.status === "Paid")
                  .reduce((sum, p) => sum + (p.amount || 0), 0)
                  .toLocaleString()}
              </Badge>
            </div>
          </div>
        </div>
      ) : null}

      {/* LATEST ANNOUNCEMENTS */}
      <section className="space-y-3 rounded-xl border border-border/80 bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
          <div className="flex items-center gap-2">
            <Megaphone className="size-4 text-primary" />
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Latest Announcements
              </h2>
              <p className="text-xs text-muted-foreground">
                Community advisories, meeting notices, and dues reminders
              </p>
            </div>
          </div>
          {isRootOrAdmin ? (
            <Button asChild variant="ghost" size="xs">
              <Link href="/announcements" className="gap-1">
                View All Announcements
                <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          ) : null}
        </div>

        {activeAnnouncements.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border/70 p-8 text-center text-sm text-muted-foreground">
            No active community announcements at the moment.
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {activeAnnouncements.slice(0, 6).map((announcement) => (
              <div
                key={announcement.id}
                className="flex flex-col justify-between rounded-xl border border-border/80 bg-muted/15 p-4"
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
                    <span className="text-[11px] text-muted-foreground">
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
                  <h3 className="text-sm font-semibold text-foreground">
                    {announcement.title}
                  </h3>
                  <p className="line-clamp-3 whitespace-pre-wrap text-xs text-muted-foreground">
                    {announcement.content}
                  </p>
                </div>
                <div className="mt-3 border-t border-border/50 pt-2 text-[11px] text-muted-foreground">
                  Posted by:{" "}
                  <span className="font-medium text-foreground">
                    {announcement.author_name}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* LATEST PAYMENT RECORDS (REMITTANCE FORM TABLE) */}
      <section className="space-y-3 rounded-xl border border-border/80 bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
          <div className="flex items-center gap-2">
            <CreditCard className="size-4 text-primary" />
            <div>
              <h2 className="text-base font-semibold text-foreground">
                {isResidence
                  ? "Latest Payment Records"
                  : "Latest Payment Records — Remittance Form (Monthly Dues)"}
              </h2>
              <p className="text-xs text-muted-foreground">
                {isResidence
                  ? "Recent monthly dues and payment statuses recorded for your household"
                  : "Recent monthly dues payments across registered residences"}
              </p>
            </div>
          </div>

          {!isResidence ? (
            <Button asChild variant="ghost" size="xs">
              <Link
                href={isCollector ? "/collector-payments" : "/payment-record"}
                className="gap-1"
              >
                {isCollector
                  ? "Open Collector Payment List"
                  : "Open Payment Record"}
                <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          ) : null}
        </div>

        {(isResidence ? residentPayments : allPayments).length === 0 ? (
          <div className="rounded-xl border border-dashed border-border/70 p-8 text-center text-sm text-muted-foreground">
            No payment records found yet.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border/80">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/50 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="px-3 py-2.5">DATE</th>
                  <th className="px-3 py-2.5">SURNAME</th>
                  <th className="px-3 py-2.5">FIRST NAME</th>
                  <th className="px-3 py-2.5">STREET</th>
                  <th className="px-3 py-2.5 text-center">#</th>
                  <th className="px-3 py-2.5 text-center">Blk</th>
                  <th className="px-3 py-2.5 text-center">Lot</th>
                  <th className="px-3 py-2.5 text-center">OR #</th>
                  <th className="px-3 py-2.5 text-right">AMOUNT</th>
                  <th className="px-3 py-2.5">APPLICABLE PERIOD</th>
                  <th className="px-3 py-2.5">STATUS</th>
                  <th className="px-3 py-2.5">PREPARED BY</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {(isResidence ? residentPayments : allPayments)
                  .slice(0, 10)
                  .map((item) => {
                    const surname =
                      item.residence.last_name ||
                      item.residence.name.split(" ").slice(-1)[0] ||
                      item.residence.name
                    const firstName =
                      item.residence.first_name ||
                      item.residence.name.split(" ").slice(0, -1).join(" ") ||
                      "—"
                    const period = item.applicable_period || ""
                    const isPrevYear = period.includes("2025")

                    return (
                      <tr
                        key={`${item.residence.id}-${item.id}`}
                        className="hover:bg-muted/30"
                      >
                        <td className="whitespace-nowrap px-3 py-2 font-mono">
                          {formatRemittanceDateStr(
                            item.paid_at,
                            item.created_at
                          )}
                        </td>
                        <td className="px-3 py-2 font-semibold text-foreground">
                          <DisplayValue value={surname} />
                        </td>
                        <td className="px-3 py-2">
                          <DisplayValue value={firstName} />
                        </td>
                        <td className="px-3 py-2">
                          <DisplayValue value={item.residence.street} />
                        </td>
                        <td className="px-3 py-2 text-center font-mono">
                          <DisplayValue value={item.residence.house_number} />
                        </td>
                        <td className="px-3 py-2 text-center font-mono">
                          <DisplayValue value={item.residence.blk} />
                        </td>
                        <td className="px-3 py-2 text-center font-mono">
                          <DisplayValue value={item.residence.lot} />
                        </td>
                        <td className="px-3 py-2 text-center font-mono font-semibold text-foreground">
                          {item.reference_no}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-right font-mono font-semibold text-foreground">
                          {Number(item.amount || 0).toLocaleString("en-PH", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>
                        <td className="px-3 py-2">
                          {period ? (
                            <span
                              className={`inline-block rounded px-2 py-0.5 text-[11px] font-medium ${
                                isPrevYear
                                  ? "bg-amber-300/80 text-amber-950"
                                  : "bg-muted text-foreground"
                              }`}
                            >
                              {period}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="px-3 py-2">
                          {item.status === "Paid" ? (
                            <Badge className="gap-1 bg-emerald-600 text-[10px] text-white hover:bg-emerald-600">
                              <CheckCircle2 className="size-3" />
                              Paid
                            </Badge>
                          ) : (
                            <Badge
                              variant="outline"
                              className="gap-1 border-amber-300 bg-amber-50/80 text-[10px] text-amber-800"
                            >
                              <Clock className="size-3" />
                              Pending
                            </Badge>
                          )}
                        </td>
                        <td className="px-3 py-2 text-muted-foreground">
                          <DisplayValue value={item.added_by} />
                        </td>
                      </tr>
                    )
                  })}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-border bg-muted/30 font-semibold">
                  <td colSpan={8} className="px-3 py-2 text-right text-xs">
                    TOTAL AMOUNT (SHOWN):
                  </td>
                  <td className="bg-amber-300/85 px-3 py-2 text-right font-mono text-xs font-bold text-amber-950">
                    ₱
                    {(isResidence ? residentPayments : allPayments)
                      .slice(0, 10)
                      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
                      .toLocaleString("en-PH", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                  </td>
                  <td colSpan={3} />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
