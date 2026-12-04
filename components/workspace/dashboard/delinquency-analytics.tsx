import { AlertTriangle, TrendingUp } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { MonthlyPaymentPoint } from "@/components/workspace/dashboard/admin-analytics"
import { evaluateHouseholdStanding } from "@/lib/standing"
import type { ResidenceRecord } from "@/lib/workspace"

export function DelinquencyRiskAnalytics({
  residences,
  monthlyPoints,
  currentMonth,
}: {
  residences: ResidenceRecord[]
  monthlyPoints: MonthlyPaymentPoint[]
  currentMonth: string
}) {
  // 1. Simple 3-month moving average collection forecast
  const nonZeroMonths = monthlyPoints.filter((m) => m.paid > 0)
  const recentWindow = nonZeroMonths.slice(-3)
  const avgMonthlyCollection = recentWindow.length
    ? recentWindow.reduce((sum, m) => sum + m.paid, 0) / recentWindow.length
    : 0
  const projectedQuarter = avgMonthlyCollection * 3

  // 2. Street delinquency / unpaid rate ranking
  const streetMap = new Map<
    string,
    { street: string; total: number; unpaid: number; delinquent: number }
  >()
  for (const res of residences) {
    const street = res.street?.trim() || "Unassigned Street"
    const st = evaluateHouseholdStanding(res, currentMonth)
    const entry = streetMap.get(street) ?? {
      street,
      total: 0,
      unpaid: 0,
      delinquent: 0,
    }
    entry.total += 1
    if (!st.currentMonthPaid) entry.unpaid += 1
    if (st.standing === "Delinquent") entry.delinquent += 1
    streetMap.set(street, entry)
  }

  const highRiskStreets = Array.from(streetMap.values())
    .map((s) => ({
      ...s,
      unpaidRate: s.total > 0 ? Math.round((s.unpaid / s.total) * 100) : 0,
    }))
    .sort((a, b) => b.unpaidRate - a.unpaidRate || b.unpaid - a.unpaid)
    .slice(0, 5)

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <TrendingUp className="size-4 text-primary" />
          <CardTitle className="text-sm font-semibold">
            Collection Forecast &amp; Delinquency Risk Analytics
          </CardTitle>
        </div>
        <CardDescription className="text-xs">
          Decision-support projection based on recent collections and
          auto-flagged streets with the highest unpaid rates.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2 rounded-xl border bg-muted/20 p-4">
          <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Projected Monthly Collection (3-Mo Trend)
          </p>
          <p className="font-mono text-2xl font-bold text-primary">
            PHP{" "}
            {avgMonthlyCollection.toLocaleString("en-PH", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </p>
          <p className="text-xs text-muted-foreground">
            Projected 3-Month Total:{" "}
            <span className="font-mono font-semibold text-foreground">
              PHP{" "}
              {projectedQuarter.toLocaleString("en-PH", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
          </p>
        </div>

        <div className="space-y-2 rounded-xl border bg-muted/20 p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            <AlertTriangle className="size-3.5 text-destructive" />
            High-Risk Streets (Unpaid Rate)
          </p>
          {highRiskStreets.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No street data available yet.
            </p>
          ) : (
            <div className="space-y-1.5">
              {highRiskStreets.map((item) => (
                <div
                  key={item.street}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <span className="truncate font-medium">{item.street}</span>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="text-muted-foreground">
                      {item.unpaid}/{item.total} unpaid
                    </span>
                    <Badge
                      variant={
                        item.unpaidRate >= 50
                          ? "destructive"
                          : item.unpaidRate > 0
                            ? "secondary"
                            : "default"
                      }
                    >
                      {item.unpaidRate}%
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
