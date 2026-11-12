import { RecentReportsTable } from "@/app/(workspace)/dashboard/datatable"
import Link from "next/link"
import {
  ArrowUpRight,
  FileText,
  Clock,
  CheckCircle2,
  Users,
  ShieldCheck,
  File,
} from "lucide-react"
import { requirePageAccess } from "@/lib/session"
import { loadWorkspace } from "@/lib/workspace-data"
import { navigationFor } from "@/lib/workspace"
import { summarizePeople } from "@/lib/dashboard-summary"
import { PeopleSummary } from "@/app/(workspace)/dashboard/people-summary"
import { Badge } from "@/components/ui/badge"
import { NumberTicker } from "@/components/ui/number-ticker"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"

export default async function DashboardPage() {
  const session = await requirePageAccess("dashboard")
  const data = await loadWorkspace(session)
  const pending = data.reports.filter((r) => r.status === "Pending").length
  const reviewing = data.reports.filter(
    (r) => r.status === "Under Review"
  ).length
  const resolved = data.reports.filter((r) => r.status === "Resolved").length
  const holds = data.records.filter((r) => r.clearance === "On Hold").length
  const reportHref =
    session.role === 5
      ? "/my-reports"
      : session.role === 4
        ? "/class-reports"
        : session.role === 3
          ? "/report-summaries"
          : "/manage-reports"
  const metrics =
    session.role === 3
      ? [
        { label: "Students", value: data.records.length, icon: Users },
        { label: "Clearances on hold", value: holds, icon: Clock },
        {
          label: "Cleared students",
          value: data.records.length - holds,
          icon: ShieldCheck,
        },
      ]
      : [
        {
          label:
            session.role === 5
              ? "My reports"
              : session.role === 4
                ? "Advisory reports"
                : "Total reports",
          value: data.reports.length,
          icon: FileText,
        },
        { label: "Pending", value: pending, icon: Clock },
        { label: "Under review", value: reviewing, icon: Users },
        { label: "Resolved", value: resolved, icon: CheckCircle2 },
      ]
  return (
    <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="border-l-4 border-primary pl-4">
          <Badge className="text-xs">{session.roleLabel}</Badge>
          <h1 className="mt-1 text-2xl text-accent-foreground font-semibold tracking-tight">
            Welcome, {session.name}
          </h1>
          {/* <p className="text-xs text-muted-foreground">
            {session.role === 5
              ? "Track your reports and school clearance."
              : session.role === 4
                ? "Stay up to date with your advisory students."
                : "Student wellbeing at a glance."}
          </p> */}
        </div>
        {/* <Badge className="text-xs">
          St. Agnes Academy
        </Badge> */}
      </div>
      {/* {session.role !== 5 && (
        <PeopleSummary
          summary={summarizePeople(data.people, data.catalog)}
          showAccountTotals={session.role <= 2}
          scoped={session.role === 4}
        />
      )}
      <section
        aria-label="Overview"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {metrics.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border bg-secondary p-5 shadow-sm flex items-center justify-between"
          >
            <span className="mb-4 grid size-15 place-items-center rounded-xl bg-primary text-primary-forground">
              <item.icon className="size-8" />
            </span>
            <span className="flex flex-col items-end">
              <NumberTicker className="text-3xl font-bold" value={item.value} />
              <p className="mt-1 text-xs text-secondary-foreground">{item.label}</p>
            </span>
          </div>
        ))}
      </section>
      {session.role === 5 && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-primary/5 p-5">
          <div>
            <h2 className="font-medium">
              Clearance status: {data.records[0]?.clearance || "Not available"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {data.records[0]?.openCases || 0} open case(s). Contact the
              prefect for assistance.
            </p>
          </div>
          <Link
            className="rounded-lg bg-primary px-5 py-3 text-sm font-medium text-primary-foreground"
            href="/submit-report"
          >
            Report an incident
          </Link>
        </div>
      )}
      <section className="rounded-xl border bg-card">
        <div className="flex items-center justify-between border-b p-5">
          <Label className="font-bold uppercase text-base"><File className="size-4" /> Recent reports</Label>
          <Link
            href={reportHref}
          >
            <Button className="text-sm" variant="link" size="sm">
              View all Reports <ArrowUpRight className="size-4" />
            </Button>
          </Link>
        </div>
        <div className="p-4">
          <RecentReportsTable reports={data.reports} />
        </div>
      </section>

      <section>
        <Label className="mb-3 text-base font-bold uppercase"><ArrowUpRight className="size-4" /> Quick access</Label>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {navigationFor(session.role)
            .filter((item) => item.group !== "Account")
            .map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group flex items-center justify-between gap-4 rounded-xl border bg-secondary p-4 transition-colors hover:bg-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
              >
                <div>
                  <p className="text-sm font-medium">{item.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {item.description}
                  </p>
                </div>
                <ArrowUpRight className="size-4 shrink-0 text-muted-foreground group-hover:text-primary" />
              </Link>
            ))}
        </div>
      </section> */}
    </div>
  )
}
