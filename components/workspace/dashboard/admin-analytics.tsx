"use client"

import * as React from "react"
import { Bar, BarChart, CartesianGrid, Cell, Label, Pie, PieChart, XAxis, YAxis } from "recharts"
import { BarChart3, PieChart as PieChartIcon } from "lucide-react"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

export type MonthlyPaymentPoint = {
  month: string
  monthFull: string
  paid: number
  pending: number
  count: number
}

export type ResidenceStatusSlice = {
  key: "paid" | "overdue" | "unpaid"
  label: string
  count: number
  fill: string
}

interface AdminDashboardAnalyticsProps {
  monthlyByYear: Record<string, MonthlyPaymentPoint[]>
  availableYears: string[]
  defaultYear: string
  residenceStatusSlices: ResidenceStatusSlice[]
  totalResidences: number
  currentBillingMonth: string
}

const monthlyChartConfig = {
  paid: {
    label: "Paid",
    color: "rgb(16, 185, 129)",
  },
  pending: {
    label: "Pending",
    color: "rgb(245, 158, 11)",
  },
} satisfies ChartConfig

const pieChartConfig = {
  count: {
    label: "Residences",
  },
  paid: {
    label: "Paid",
    color: "rgb(16, 185, 129)",
  },
  overdue: {
    label: "Overdue",
    color: "rgb(239, 68, 68)",
  },
  unpaid: {
    label: "Unpaid (Current)",
    color: "rgb(245, 158, 11)",
  },
} satisfies ChartConfig

function formatPhp(value: number) {
  return `PHP ${value.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function formatCompactPhp(value: number) {
  if (value === 0) return "₱0"
  if (value >= 1_000_000) return `₱${(value / 1_000_000).toFixed(1)}M`
  if (value >= 1_000) return `₱${(value / 1_000).toFixed(value % 1_000 === 0 ? 0 : 1)}k`
  return `₱${value}`
}

export function AdminDashboardAnalytics({
  monthlyByYear,
  availableYears,
  defaultYear,
  residenceStatusSlices,
  totalResidences,
  currentBillingMonth,
}: AdminDashboardAnalyticsProps) {
  const [selectedYear, setSelectedYear] = React.useState(defaultYear)

  const monthlyData = React.useMemo(
    () => monthlyByYear[selectedYear] ?? [],
    [monthlyByYear, selectedYear]
  )

  const yearPaidTotal = React.useMemo(
    () => monthlyData.reduce((sum, item) => sum + item.paid, 0),
    [monthlyData]
  )
  const yearPendingTotal = React.useMemo(
    () => monthlyData.reduce((sum, item) => sum + item.pending, 0),
    [monthlyData]
  )
  const yearTxCount = React.useMemo(
    () => monthlyData.reduce((sum, item) => sum + item.count, 0),
    [monthlyData]
  )

  const activePieSlices = React.useMemo(
    () => residenceStatusSlices.filter((slice) => slice.count > 0),
    [residenceStatusSlices]
  )

  const paidSlice = residenceStatusSlices.find((s) => s.key === "paid")
  const overdueSlice = residenceStatusSlices.find((s) => s.key === "overdue")
  const unpaidSlice = residenceStatusSlices.find((s) => s.key === "unpaid")

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Payment Per Month Bar Chart */}
      <Card className="lg:col-span-7 xl:col-span-8">
        <CardHeader className="border-b border-border/60">
          <div className="flex items-center gap-2">
            <div className="flex size-7 items-center justify-center rounded-lg bg-primary/15 text-primary">
              <BarChart3 className="size-4" />
            </div>
            <div>
              <CardTitle className="text-base font-semibold">
                Payment per Month
              </CardTitle>
              <CardDescription className="text-xs">
                Monthly dues collected in {selectedYear} ({yearTxCount} transaction
                {yearTxCount === 1 ? "" : "s"})
              </CardDescription>
            </div>
          </div>

          {availableYears.length > 0 ? (
            <CardAction>
              <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger className="h-8 w-[104px] text-xs" aria-label="Select year">
                  <SelectValue placeholder="Year" />
                </SelectTrigger>
                <SelectContent align="end">
                  {availableYears.map((year) => (
                    <SelectItem key={year} value={year} className="text-xs">
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardAction>
          ) : null}
        </CardHeader>

        <CardContent className="pt-2">
          <ChartContainer
            config={monthlyChartConfig}
            className="h-[290px] w-full aspect-auto"
          >
            <BarChart
              accessibilityLayer
              data={monthlyData}
              margin={{ top: 10, right: 12, left: 4, bottom: 0 }}
            >
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="month"
                tickLine={false}
                tickMargin={10}
                axisLine={false}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={54}
                tickFormatter={(value) => formatCompactPhp(Number(value) || 0)}
              />
              <ChartTooltip
                cursor={{ fill: "var(--muted)", opacity: 0.4 }}
                content={
                  <ChartTooltipContent
                    labelFormatter={(_, payload) => {
                      const full = payload?.[0]?.payload?.monthFull
                      return typeof full === "string"
                        ? `${full} ${selectedYear}`
                        : selectedYear
                    }}
                    formatter={(value, name) => (
                      <div className="flex w-full items-center justify-between gap-4">
                        <span className="text-muted-foreground capitalize">
                          {name === "paid" ? "Paid" : "Pending"}
                        </span>
                        <span className="font-mono font-semibold text-foreground tabular-nums">
                          {formatPhp(Number(value) || 0)}
                        </span>
                      </div>
                    )}
                  />
                }
              />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar
                dataKey="paid"
                fill="var(--color-paid)"
                radius={[4, 4, 0, 0]}
                maxBarSize={32}
              />
              <Bar
                dataKey="pending"
                fill="var(--color-pending)"
                radius={[4, 4, 0, 0]}
                maxBarSize={32}
              />
            </BarChart>
          </ChartContainer>
        </CardContent>

        <CardFooter className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="size-2.5 rounded-full bg-emerald-500" />
            <span className="text-muted-foreground">Paid ({selectedYear}):</span>
            <span className="font-mono font-semibold text-foreground">
              {formatPhp(yearPaidTotal)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="size-2.5 rounded-full bg-amber-500" />
            <span className="text-muted-foreground">Pending:</span>
            <span className="font-mono font-semibold text-foreground">
              {formatPhp(yearPendingTotal)}
            </span>
          </div>
        </CardFooter>
      </Card>

      {/* Residence Paid & Overdue Pie Chart */}
      <Card className="flex flex-col lg:col-span-5 xl:col-span-4">
        <CardHeader className="border-b border-border/60">
          <div className="flex items-center gap-2">
            <div className="flex size-7 items-center justify-center rounded-lg bg-primary/15 text-primary">
              <PieChartIcon className="size-4" />
            </div>
            <div>
              <CardTitle className="text-base font-semibold">
                Residence Paid &amp; Overdue
              </CardTitle>
              <CardDescription className="text-xs">
                Billing status as of {currentBillingMonth}
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex flex-1 flex-col items-center justify-center pt-2">
          {totalResidences === 0 || activePieSlices.length === 0 ? (
            <div className="flex h-[240px] w-full items-center justify-center rounded-xl border border-dashed border-border/70 text-xs text-muted-foreground">
              No active residences to display.
            </div>
          ) : (
            <ChartContainer
              config={pieChartConfig}
              className="mx-auto aspect-square h-[240px] w-full max-w-[260px]"
            >
              <PieChart>
                <ChartTooltip
                  cursor={false}
                  content={
                    <ChartTooltipContent
                      hideLabel
                      nameKey="key"
                      formatter={(value, _name, item) => {
                        const count = Number(value) || 0
                        const pct =
                          totalResidences > 0
                            ? Math.round((count / totalResidences) * 100)
                            : 0
                        const sliceLabel =
                          typeof item.payload?.label === "string"
                            ? item.payload.label
                            : String(item.name ?? "")
                        return (
                          <div className="flex w-full items-center justify-between gap-4">
                            <span className="text-muted-foreground">
                              {sliceLabel}
                            </span>
                            <span className="font-mono font-semibold text-foreground tabular-nums">
                              {count} ({pct}%)
                            </span>
                          </div>
                        )
                      }}
                    />
                  }
                />
                <Pie
                  data={activePieSlices}
                  dataKey="count"
                  nameKey="key"
                  innerRadius={62}
                  outerRadius={92}
                  strokeWidth={4}
                  paddingAngle={2}
                >
                  {activePieSlices.map((entry) => (
                    <Cell key={entry.key} fill={entry.fill} />
                  ))}
                  <Label
                    content={({ viewBox }) => {
                      if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                        return (
                          <text
                            x={viewBox.cx}
                            y={viewBox.cy}
                            textAnchor="middle"
                            dominantBaseline="middle"
                          >
                            <tspan
                              x={viewBox.cx}
                              y={viewBox.cy}
                              className="fill-foreground text-2xl font-bold"
                            >
                              {totalResidences.toLocaleString()}
                            </tspan>
                            <tspan
                              x={viewBox.cx}
                              y={(viewBox.cy || 0) + 20}
                              className="fill-muted-foreground text-xs"
                            >
                              Residences
                            </tspan>
                          </text>
                        )
                      }
                      return null
                    }}
                  />
                </Pie>
              </PieChart>
            </ChartContainer>
          )}
        </CardContent>

        <CardFooter className="flex flex-col items-stretch gap-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-muted-foreground">
              <span className="size-2.5 rounded-full bg-emerald-500" />
              Paid
            </span>
            <span className="font-mono font-semibold text-foreground tabular-nums">
              {paidSlice?.count ?? 0}{" "}
              <span className="font-normal text-muted-foreground">
                (
                {totalResidences > 0
                  ? Math.round(((paidSlice?.count ?? 0) / totalResidences) * 100)
                  : 0}
                %)
              </span>
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-muted-foreground">
              <span className="size-2.5 rounded-full bg-red-500" />
              Overdue
            </span>
            <span className="font-mono font-semibold text-foreground tabular-nums">
              {overdueSlice?.count ?? 0}{" "}
              <span className="font-normal text-muted-foreground">
                (
                {totalResidences > 0
                  ? Math.round(
                      ((overdueSlice?.count ?? 0) / totalResidences) * 100
                    )
                  : 0}
                %)
              </span>
            </span>
          </div>

          {(unpaidSlice?.count ?? 0) > 0 ? (
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-muted-foreground">
                <span className="size-2.5 rounded-full bg-amber-500" />
                Unpaid (Current Month)
              </span>
              <span className="font-mono font-semibold text-foreground tabular-nums">
                {unpaidSlice?.count ?? 0}{" "}
                <span className="font-normal text-muted-foreground">
                  (
                  {totalResidences > 0
                    ? Math.round(
                        ((unpaidSlice?.count ?? 0) / totalResidences) * 100
                      )
                    : 0}
                  %)
                </span>
              </span>
            </div>
          ) : null}
        </CardFooter>
      </Card>
    </div>
  )
}
