"use client"

import { useState } from "react"
import { FileText, Printer } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  currentBillingMonthLabel,
  summarizeResidenceDues,
} from "@/lib/collector-status"
import { HOA_MONTHLY_DUES_RATE } from "@/lib/hoa-masterlist"
import { evaluateHouseholdStanding } from "@/lib/standing"
import type { ResidenceRecord } from "@/lib/workspace"

export function StatementOfAccountButton({
  residence,
  variant = "outline",
  size = "sm",
}: {
  residence: ResidenceRecord
  variant?: "default" | "outline" | "secondary" | "ghost"
  size?: "default" | "sm" | "xs"
}) {
  const [open, setOpen] = useState(false)
  const currentMonth = currentBillingMonthLabel()
  const dues = summarizeResidenceDues(residence.payments ?? [], currentMonth)
  const standing = evaluateHouseholdStanding(residence, currentMonth)

  const paidPayments = (residence.payments ?? []).filter(
    (p) => p.status === "Paid"
  )
  const totalPaid = paidPayments.reduce((s, p) => s + (Number(p.amount) || 0), 0)
  const unpaidMonths = residence.dues_exempt
    ? []
    : [
        ...dues.overdue_months,
        ...(dues.current_month_paid || dues.current_month_pending
          ? []
          : [currentMonth]),
      ]
  const totalBalance = unpaidMonths.length * HOA_MONTHLY_DUES_RATE

  const address = [
    residence.house_number ? `#${residence.house_number}` : "",
    residence.street,
    residence.blk ? `Blk ${residence.blk}` : "",
    residence.lot ? `Lot ${residence.lot}` : "",
    residence.subdivision,
    residence.barangay,
  ]
    .filter(Boolean)
    .join(", ")

  function printSoa() {
    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Statement of Account — ${residence.registration_no}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #111; margin: 24px; font-size: 12px; }
    h1 { font-size: 16px; margin: 0; }
    h2 { font-size: 13px; margin: 16px 0 6px; border-bottom: 1px solid #ddd; padding-bottom: 4px; }
    .header { text-align: center; border-bottom: 2px solid #111; padding-bottom: 12px; margin-bottom: 16px; }
    .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-bottom: 14px; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th, td { border: 1px solid #ddd; padding: 6px 8px; text-align: left; }
    th { background: #f5f5f5; }
    .right { text-align: right; }
    .summary { margin-top: 16px; padding: 10px; background: #f9f9f9; border: 1px solid #ddd; }
    .note { margin-top: 16px; font-size: 11px; color: #555; }
  </style>
</head>
<body>
  <div class="header">
    <h1>UNITED HILLCREST VILLAGE HOMEOWNERS ASSOCIATION, INC. (UHVHAI)</h1>
    <div>Brgy. Congress 173, North Caloocan • Since 1990</div>
    <div style="margin-top:6px;font-weight:bold;">STATEMENT OF ACCOUNT (SOA)</div>
    <div>As of ${currentMonth}</div>
  </div>
  <div class="meta">
    <div><strong>Homeowner:</strong> ${residence.name}</div>
    <div><strong>DHSUD-NCR Reg. No.:</strong> ${residence.registration_no}</div>
    <div><strong>Address:</strong> ${address || "—"}</div>
    <div><strong>Standing:</strong> ${standing.standing}</div>
    <div><strong>Gate Sticker #:</strong> ${residence.sticker_number || "Not issued"}</div>
    <div><strong>Facility Use:</strong> ${standing.facilityUse}</div>
  </div>
  <h2>Unpaid / Outstanding Months (${unpaidMonths.length})</h2>
  <p>${unpaidMonths.length ? unpaidMonths.join(", ") : "None — Account is updated."}</p>
  <div class="summary">
    <div><strong>Monthly Dues Rate:</strong> PHP ${HOA_MONTHLY_DUES_RATE.toFixed(2)} (No monetary fine/interest per HOA policy)</div>
    <div><strong>Total Outstanding Balance:</strong> PHP ${totalBalance.toLocaleString("en-PH", { minimumFractionDigits: 2 })}</div>
    <div><strong>Total Paid to Date:</strong> PHP ${totalPaid.toLocaleString("en-PH", { minimumFractionDigits: 2 })}</div>
  </div>
  <h2>Payment History (${paidPayments.length})</h2>
  <table>
    <thead>
      <tr>
        <th>OR #</th>
        <th>Date</th>
        <th>Applicable Period</th>
        <th>Channel</th>
        <th class="right">Amount (PHP)</th>
      </tr>
    </thead>
    <tbody>
      ${
        paidPayments.length === 0
          ? `<tr><td colspan="5" style="text-align:center;">No paid records yet.</td></tr>`
          : paidPayments
              .map(
                (p) => `<tr>
                  <td>${p.reference_no}</td>
                  <td>${p.paid_at || "—"}</td>
                  <td>${p.applicable_period || "—"}</td>
                  <td>${p.payment_channel || "Collector Terminal (Cash)"}</td>
                  <td class="right">${Number(p.amount || 0).toLocaleString("en-PH", { minimumFractionDigits: 2 })}</td>
                </tr>`
              )
              .join("")
      }
    </tbody>
  </table>
  <p class="note">This is a system-generated Statement of Account from the Web-Based Transaction Terminal System — UHVHAI.</p>
  <script>window.onload = () => { window.print(); }</script>
</body>
</html>`
    const win = window.open("", "_blank", "width=820,height=900")
    if (!win) return
    win.document.write(html)
    win.document.close()
  }

  return (
    <>
      <Button
        type="button"
        variant={variant}
        size={size}
        onClick={() => setOpen(true)}
      >
        <FileText className="size-3.5" />
        Statement of Account
      </Button>

      {open && (
        <Dialog open onOpenChange={(next) => !next && setOpen(false)}>
          <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                Statement of Account — {residence.registration_no}
              </DialogTitle>
              <DialogDescription>
                As of {currentMonth} · Monthly HOA Dues (PHP{" "}
                {HOA_MONTHLY_DUES_RATE.toFixed(2)}/month, no monetary penalty)
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 text-sm">
              <div className="grid gap-3 rounded-xl border bg-muted/20 p-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-muted-foreground">Homeowner</p>
                  <p className="font-semibold">{residence.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {address || "—"}
                  </p>
                </div>
                <div className="flex flex-col items-start gap-1.5 sm:items-end">
                  <Badge variant={standing.badgeVariant}>
                    {standing.standing}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    Voting: {standing.voting ? "Yes" : "No"} · Candidacy:{" "}
                    {standing.candidacy ? "Yes" : "No"} · Facility:{" "}
                    {standing.facilityUse}
                  </span>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border p-4">
                  <p className="text-xs text-muted-foreground">
                    Outstanding Balance ({unpaidMonths.length} mo)
                  </p>
                  <p className="mt-1 font-mono text-xl font-bold text-destructive">
                    PHP{" "}
                    {totalBalance.toLocaleString("en-PH", {
                      minimumFractionDigits: 2,
                    })}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {unpaidMonths.length
                      ? unpaidMonths.join(", ")
                      : "Account is up to date."}
                  </p>
                </div>

                <div className="rounded-xl border p-4">
                  <p className="text-xs text-muted-foreground">
                    Total Paid to Date
                  </p>
                  <p className="mt-1 font-mono text-xl font-bold text-primary">
                    PHP{" "}
                    {totalPaid.toLocaleString("en-PH", {
                      minimumFractionDigits: 2,
                    })}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {paidPayments.length} official receipt
                    {paidPayments.length === 1 ? "" : "s"} recorded
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOpen(false)}
                >
                  Close
                </Button>
                <Button type="button" onClick={printSoa}>
                  <Printer className="size-4" />
                  Print SOA
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}
