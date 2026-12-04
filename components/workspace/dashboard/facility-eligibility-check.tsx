"use client"

import { useMemo, useState } from "react"
import { CheckCircle2, Search, ShieldCheck, XCircle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { evaluateHouseholdStanding } from "@/lib/standing"
import type { ResidenceRecord } from "@/lib/workspace"

export function FacilityEligibilityCheck({
  residences,
  currentMonth,
}: {
  residences: ResidenceRecord[]
  currentMonth: string
}) {
  const [query, setQuery] = useState("")

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    return residences
      .filter((r) => {
        const hay = [
          r.name,
          r.registration_no,
          r.street,
          r.blk ? `blk ${r.blk}` : "",
          r.lot ? `lot ${r.lot}` : "",
          r.sticker_number ?? "",
        ]
          .join(" ")
          .toLowerCase()
        return hay.includes(q)
      })
      .slice(0, 6)
      .map((res) => ({
        residence: res,
        standing: evaluateHouseholdStanding(res, currentMonth),
      }))
  }, [query, residences, currentMonth])

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <ShieldCheck className="size-4 text-primary" />
          <CardTitle className="text-sm font-semibold">
            Facility Reservation &amp; Standing Quick-Check
          </CardTitle>
        </div>
        <CardDescription className="text-xs">
          Instantly check if a household is Good Standing (Q) or On Hold
          (Delinquent) before scheduling the Covered Court, Voting, or issuing a
          Gate Sticker.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search homeowner name, DHSUD-NCR #, street, block/lot, or sticker #..."
            className="pl-9 text-sm"
          />
        </div>

        {query.trim() && matches.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No matching residence found.
          </p>
        ) : null}

        {matches.length > 0 ? (
          <div className="grid gap-2">
            {matches.map(({ residence, standing }) => (
              <div
                key={residence.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/20 p-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    {residence.name}{" "}
                    <span className="font-mono text-xs text-muted-foreground">
                      ({residence.registration_no})
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {[
                      residence.house_number ? `#${residence.house_number}` : "",
                      residence.street,
                      residence.blk ? `Blk ${residence.blk}` : "",
                      residence.lot ? `Lot ${residence.lot}` : "",
                    ]
                      .filter(Boolean)
                      .join(", ") || "No address"}
                    {residence.sticker_number
                      ? ` · Sticker #${residence.sticker_number}`
                      : ""}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant={standing.badgeVariant}>
                    {standing.standing}
                  </Badge>
                  <Badge
                    variant={
                      standing.facilityUse === "Eligible"
                        ? "default"
                        : "destructive"
                    }
                  >
                    {standing.facilityUse === "Eligible" ? (
                      <CheckCircle2 className="size-3" />
                    ) : (
                      <XCircle className="size-3" />
                    )}
                    Facility: {standing.facilityUse}
                  </Badge>
                  <Badge variant={standing.voting ? "secondary" : "destructive"}>
                    Voting: {standing.voting ? "Yes" : "No"}
                  </Badge>
                  <Badge
                    variant={standing.candidacy ? "secondary" : "destructive"}
                  >
                    Candidacy: {standing.candidacy ? "Yes" : "No"}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
