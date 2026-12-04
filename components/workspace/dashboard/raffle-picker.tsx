"use client"

import { useState } from "react"
import { Sparkles, Ticket } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export type RaffleEntry = {
  reference_no: string
  resident_name: string
  registration_no: string
  address: string
  paid_at: string
}

export function EventRafflePicker({ entries }: { entries: RaffleEntry[] }) {
  const [winner, setWinner] = useState<RaffleEntry | null>(null)
  const [drawing, setDrawing] = useState(false)

  function drawWinner() {
    if (!entries.length || drawing) return
    setDrawing(true)
    setTimeout(() => {
      const idx = Math.floor(Math.random() * entries.length)
      setWinner(entries[idx] ?? null)
      setDrawing(false)
    }, 450)
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Ticket className="size-4 text-primary" />
              <CardTitle className="text-sm font-semibold">
                HOA Event Raffle Picker (Good Standing Only)
              </CardTitle>
            </div>
            <CardDescription className="text-xs">
              Draws from {entries.length} unique Paid Official Receipt
              {entries.length === 1 ? "" : "s"} of Qualified (Q) Good Standing
              homeowners for Quarterly / Fiesta / Christmas events.
            </CardDescription>
          </div>
          <Button
            type="button"
            size="sm"
            disabled={entries.length === 0 || drawing}
            onClick={drawWinner}
          >
            <Sparkles className="size-3.5" />
            {drawing ? "Drawing…" : "Draw Winner"}
          </Button>
        </div>
      </CardHeader>

      {winner ? (
        <CardContent>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/40 bg-primary/5 p-4">
            <div className="space-y-0.5">
              <Badge variant="default">Winner Drawn</Badge>
              <p className="mt-1 text-base font-bold text-foreground">
                {winner.resident_name}
              </p>
              <p className="text-xs text-muted-foreground">
                DHSUD-NCR: {winner.registration_no} · {winner.address || "UHVHAI"}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Winning OR #</p>
              <p className="font-mono text-base font-bold text-primary">
                {winner.reference_no}
              </p>
              <p className="text-xs text-muted-foreground">{winner.paid_at}</p>
            </div>
          </div>
        </CardContent>
      ) : null}
    </Card>
  )
}
