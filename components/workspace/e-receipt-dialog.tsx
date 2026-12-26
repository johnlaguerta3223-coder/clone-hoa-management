"use client"

import { CheckCircle2, Printer, Receipt } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import type { FlattenedPaymentRow } from "@/app/(workspace)/payment-record/client"

function formatPhp(val: number) {
  return `PHP ${val.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export function EReceiptDialog({
  payment,
  onClose,
}: {
  payment: FlattenedPaymentRow
  onClose: () => void
}) {
  const receiptNumber = payment.receipt_no || payment.reference_no
  const amountDue = payment.amount_due ?? 150
  const remaining = Math.max(0, amountDue - payment.amount)
  const verifiedAt = payment.approved_at
    ? new Date(payment.approved_at).toLocaleString("en-PH", {
        timeZone: "Asia/Manila",
        dateStyle: "medium",
        timeStyle: "short",
      })
    : payment.paid_at || "—"

  function printReceipt() {
    const win = window.open("", "_blank", "width=720,height=860")
    if (!win) {
      window.print()
      return
    }
    const statusColor =
      payment.status === "Paid" ? "#15803d" : "#b45309"
    win.document.write(`<!doctype html>
<html>
<head>
  <title>UHVHAI E-Receipt ${receiptNumber}</title>
  <style>
    body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 32px; background: #fff; }
    .card { max-width: 600px; margin: 0 auto; border: 2px solid #15803d; border-radius: 12px; overflow: hidden; }
    .header { background: #15803d; color: #fff; padding: 20px 24px; text-align: center; }
    .header h1 { margin: 0; font-size: 18px; letter-spacing: .5px; }
    .header p { margin: 4px 0 0; font-size: 12px; opacity: .92; }
    .body { padding: 24px; }
    .top { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px dashed #cbd5e1; padding-bottom: 14px; margin-bottom: 16px; }
    .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: bold; color: #fff; background: ${statusColor}; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    td { padding: 8px 0; border-bottom: 1px solid #f1f5f9; }
    td.label { color: #64748b; width: 42%; }
    td.val { text-align: right; font-weight: 600; }
    .total { font-size: 18px; color: #15803d; }
    .footer { background: #f8fafc; padding: 14px 24px; font-size: 11px; color: #475569; text-align: center; border-top: 1px solid #e2e8f0; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h1>UNITED HILLCREST VILLAGE HOMEOWNERS ASSOCIATION, INC.</h1>
      <p>Brgy. Congress 173, Zone 15, District 1, North Caloocan City · Since 1990</p>
      <p style="margin-top:8px;font-weight:bold;letter-spacing:1px;">OFFICIAL DIGITAL ACKNOWLEDGEMENT / E-RECEIPT</p>
    </div>
    <div class="body">
      <div class="top">
        <div>
          <div style="font-size:11px;color:#64748b;">E-RECEIPT NO.</div>
          <div style="font-family:monospace;font-size:16px;font-weight:bold;">${receiptNumber}</div>
        </div>
        <span class="badge">${payment.status.toUpperCase()}</span>
      </div>
      <table>
        <tr><td class="label">Homeowner Name</td><td class="val">${payment.residence_name}</td></tr>
        <tr><td class="label">DHSUD-NCR Registration No.</td><td class="val" style="font-family:monospace;">${payment.registration_no}</td></tr>
        <tr><td class="label">Household Address</td><td class="val">${payment.address_summary || "—"}</td></tr>
        <tr><td class="label">Applicable Billing Period</td><td class="val">${payment.applicable_period || "—"}</td></tr>
        <tr><td class="label">Payment Channel</td><td class="val">${payment.payment_channel || "HOA Payment"}</td></tr>
        ${payment.proof_reference ? `<tr><td class="label">Proof Reference No.</td><td class="val" style="font-family:monospace;">${payment.proof_reference}</td></tr>` : ""}
        <tr><td class="label">Payment Date</td><td class="val">${payment.paid_at || "—"}</td></tr>
        <tr><td class="label">Amount Paid</td><td class="val total">${formatPhp(payment.amount)}</td></tr>
        ${payment.status === "Partially Paid" && remaining > 0 ? `<tr><td class="label">Remaining Balance</td><td class="val" style="color:#b45309;">${formatPhp(remaining)}</td></tr>` : ""}
        <tr><td class="label">Verified By</td><td class="val">${payment.approved_by || payment.added_by || "HOA Officer"}</td></tr>
        <tr><td class="label">Verified On</td><td class="val">${verifiedAt}</td></tr>
      </table>
    </div>
    <div class="footer">
      This is a system-generated Digital E-Receipt issued by the UHVHAI HOA Management System. No physical signature required.
    </div>
  </div>
  <script>window.onload = function(){ window.print(); }</script>
</body>
</html>`)
    win.document.close()
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Receipt className="size-5 text-primary" />
            Official Digital E-Receipt
          </DialogTitle>
          <DialogDescription>
            Acknowledgement receipt generated automatically upon HOA
            verification.
          </DialogDescription>
        </DialogHeader>

        <div className="overflow-hidden rounded-xl border-2 border-primary/40 bg-card">
          <div className="bg-primary px-4 py-3 text-center text-primary-foreground">
            <p className="text-xs font-bold tracking-wider uppercase">
              United Hillcrest Village Homeowners Association, Inc.
            </p>
            <p className="text-[11px] opacity-90">
              Brgy. Congress 173, North Caloocan City · Official E-Receipt
            </p>
          </div>

          <div className="space-y-4 p-4 text-xs">
            <div className="flex items-center justify-between border-b border-dashed pb-3">
              <div>
                <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                  E-Receipt No.
                </p>
                <p className="font-mono text-sm font-bold text-primary">
                  {receiptNumber}
                </p>
              </div>
              <Badge
                variant={payment.status === "Paid" ? "default" : "secondary"}
                className="gap-1"
              >
                <CheckCircle2 className="size-3" />
                {payment.status}
              </Badge>
            </div>

            <dl className="space-y-2">
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Homeowner</dt>
                <dd className="text-right font-semibold">
                  {payment.residence_name}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">DHSUD-NCR Reg. No.</dt>
                <dd className="text-right font-mono">
                  {payment.registration_no}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Address</dt>
                <dd className="text-right">{payment.address_summary || "—"}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Billing Period</dt>
                <dd className="text-right font-medium">
                  {payment.applicable_period}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Payment Channel</dt>
                <dd className="text-right">
                  {payment.payment_channel || "HOA Payment"}
                </dd>
              </div>
              {payment.proof_reference && (
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Proof Reference</dt>
                  <dd className="text-right font-mono">
                    {payment.proof_reference}
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-2 border-t pt-2">
                <dt className="font-semibold text-foreground">Amount Paid</dt>
                <dd className="font-mono text-base font-bold text-primary">
                  {formatPhp(payment.amount)}
                </dd>
              </div>
              {payment.status === "Partially Paid" && remaining > 0 && (
                <div className="flex justify-between gap-2 text-amber-700 dark:text-amber-300">
                  <dt className="font-medium">Remaining Balance</dt>
                  <dd className="font-mono font-bold">
                    {formatPhp(remaining)}
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-2 border-t pt-2">
                <dt className="text-muted-foreground">Verified By</dt>
                <dd className="text-right font-medium">
                  {payment.approved_by || payment.added_by}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Verified On</dt>
                <dd className="text-right">{verifiedAt}</dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button type="button" onClick={printReceipt} className="gap-1.5">
            <Printer className="size-4" />
            Print / Save PDF E-Receipt
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
