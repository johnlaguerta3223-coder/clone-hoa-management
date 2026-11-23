"use client"

import { CheckCircle2, CreditCard, Printer } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { PrinterAnimation } from "@/components/terminal/printer-animation"
import type { TerminalReceiptData } from "@/components/terminal/terminal-receipt"
import type { SystemSettings } from "@/lib/system-settings"

export function ReceiptView({
  receipt,
  systemName,
  systemSettings,
  printMethodUsed,
  onPrinted,
  onDirectPrint,
  onNewTransaction,
}: {
  receipt: TerminalReceiptData
  systemName: string
  systemSettings?: SystemSettings
  printMethodUsed: string
  onPrinted: () => void
  onDirectPrint: () => void
  onNewTransaction: () => void
}) {
  return (
    <main className="flex min-h-screen min-h-svh flex-col bg-background p-4 pb-24">
      {/* <header className="mb-4 flex items-center justify-between border-b pb-3">
        <div className="flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
            <CheckCircle2 className="size-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-foreground">
              Direct Print &amp; Receipt
            </h1>
            <p className="text-[11px] text-muted-foreground">
              OR #{receipt.reference_no} • {systemName}
            </p>
          </div>
        </div>
        <Badge
          variant="outline"
          className="gap-1 border-emerald-400 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
        >
          <Printer className="size-3" />
          {systemSettings?.printer_paper_width || "58mm"}
        </Badge>
      </header> */}

      <div className="my-auto py-2">
        <PrinterAnimation
          key={receipt.reference_no}
          data={receipt}
          settings={systemSettings}
          onPrinted={onPrinted}
        />
      </div>

      <div
        className="fixed inset-x-0 bottom-0 z-20 border-t bg-background/95 px-4 pt-3 pb-3 backdrop-blur"
        style={{
          paddingBottom: "max(0.75rem, env(safe-area-inset-bottom, 0px))",
        }}
      >
        {printMethodUsed ? (
          <div className="mb-2 text-center text-[11px] text-muted-foreground">
            Printer:{" "}
            <strong className="font-mono text-foreground">
              {printMethodUsed}
            </strong>
          </div>
        ) : null}
        <div className="flex gap-2">
          <Button
            type="button"
            variant="default"
            size="lg"
            className="h-12 flex-1 gap-1.5 rounded-xl text-xs font-bold shadow-md"
            onClick={onDirectPrint}
          >
            <Printer className="size-4" />
            Print IposPrinter
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="lg"
            className="h-12 flex-1 gap-1.5 rounded-xl text-xs font-semibold"
            onClick={onNewTransaction}
          >
            <CreditCard className="size-4" />
            New Transaction
          </Button>
        </div>
      </div>
    </main>
  )
}
