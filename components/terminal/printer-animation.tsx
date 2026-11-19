"use client"

import { useEffect, useState } from "react"
import { CheckCircle2, Printer } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  TerminalReceipt,
  type TerminalReceiptData,
} from "@/components/terminal/terminal-receipt"
import type { SystemSettings } from "@/lib/system-settings"

const PRINT_DURATION_MS = 2500

/** Full page animated thermal printer that feeds out the receipt. */
export function PrinterAnimation({
  data,
  settings,
  onPrinted,
}: {
  data: TerminalReceiptData
  settings?: SystemSettings
  onPrinted?: () => void
}) {
  const [printed, setPrinted] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPrinted(true)
      onPrinted?.()
    }, PRINT_DURATION_MS)
    return () => window.clearTimeout(timer)
  }, [onPrinted])

  return (
    <div className="flex w-full flex-col items-center">
      {/* Printer machine casing */}
      <div className="relative z-10 w-full max-w-[21rem] rounded-2xl bg-gradient-to-b from-neutral-800 to-neutral-950 px-5 pt-3.5 pb-4 shadow-2xl border border-neutral-700/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-neutral-300 uppercase">
            <Printer className="size-4 text-emerald-400" />
            <span>
              {settings?.printer_type === "escpos_bluetooth"
                ? "BT Printer"
                : settings?.printer_type === "escpos_usb"
                  ? "USB Printer"
                  : settings?.printer_type === "escpos_network"
                    ? "Network Printer"
                    : "Thermal Printer"}
            </span>
            <span className="text-[10px] text-neutral-400 font-mono">
              ({settings?.printer_paper_width || "58mm"})
            </span>
          </div>
          <span
            className={cn(
              "size-2.5 rounded-full transition-colors",
              printed
                ? "bg-emerald-400 shadow-[0_0_10px] shadow-emerald-400"
                : "animate-ping bg-amber-400 shadow-[0_0_10px] shadow-amber-400"
            )}
            aria-hidden="true"
          />
        </div>
        {/* Paper feeder mouth */}
        <div className="mt-3.5 h-2.5 rounded-full bg-black ring-1 ring-white/10 shadow-inner" />
      </div>

      {/* Paper feeding out of the slot */}
      <div className="relative -mt-3 w-full max-w-[19rem] overflow-hidden drop-shadow-md">
        <div
          className={cn(
            "origin-top animate-receipt-print motion-reduce:animate-none",
            "[clip-path:polygon(0_0,100%_0,100%_calc(100%-6px),95%_100%,90%_calc(100%-6px),85%_100%,80%_calc(100%-6px),75%_100%,70%_calc(100%-6px),65%_100%,60%_calc(100%-6px),55%_100%,50%_calc(100%-6px),45%_100%,40%_calc(100%-6px),35%_100%,30%_calc(100%-6px),25%_100%,20%_calc(100%-6px),15%_100%,10%_calc(100%-6px),5%_100%,0_calc(100%-6px))]"
          )}
        >
          <TerminalReceipt
            data={data}
            settings={settings}
            className="pt-6 pb-7"
          />
        </div>
      </div>

      <p
        className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground"
        aria-live="polite"
      >
        {printed ? (
          <>
            <CheckCircle2 className="size-4 text-emerald-500" />
            Receipt feed completed
          </>
        ) : (
          <>
            <Printer className="size-4 animate-bounce text-primary" />
            Printing receipt…
          </>
        )}
      </p>
    </div>
  )
}
