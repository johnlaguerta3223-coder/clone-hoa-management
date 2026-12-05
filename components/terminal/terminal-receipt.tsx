import { resolvePaymentReceiptBreakdown } from "@/lib/payment-months"
import { cn } from "@/lib/utils"
import type { SystemSettings } from "@/lib/system-settings"

export type TerminalReceiptData = {
  reference_no: string
  applicable_period: string
  months: string[]
  amount: number
  subtotal?: number
  discount?: number
  promo_free_months?: number
  amount_received?: number
  change?: number
  paid_at: string
  created_at: number
  status: "Paid"
  channel?: string
  good_standing?: boolean
  standing?: string
  overdue_remaining?: number
  collector_name: string
  notes: string
  residence: {
    name: string
    registration_no: string
    address: string
  }
}

function formatCurrencyLabel(value: number, symbol = "PHP") {
  const trimmed = symbol.trim()
  const normalized = trimmed && /^[\x20-\x7E]+$/.test(trimmed) ? trimmed : "PHP"
  const prefix = /^[A-Za-z]+$/.test(normalized) ? `${normalized} ` : normalized
  return `${prefix}${value.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function Row({
  label,
  value,
  strong,
}: {
  label: string
  value: React.ReactNode
  strong?: boolean
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="shrink-0 text-neutral-500">{label}</span>
      <span
        className={cn(
          "text-right break-words",
          strong && "font-bold text-neutral-900"
        )}
      >
        {value}
      </span>
    </div>
  )
}

function Divider() {
  return <div className="my-2 border-t border-dashed border-neutral-400" />
}

/**
 * Thermal-printer style official receipt.
 * Uses dynamic system settings configured by Root.
 */
export function TerminalReceipt({
  data,
  settings,
  id,
  className,
}: {
  data: TerminalReceiptData
  settings?: SystemSettings
  id?: string
  className?: string
}) {
  const issued = new Date(data.created_at)
  const date = issued.toLocaleDateString("en-PH", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "short",
    day: "2-digit",
  })
  const time = issued.toLocaleTimeString("en-PH", {
    timeZone: "Asia/Manila",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  })
  const { subtotal, discount, promoFreeMonths, perMonth } =
    resolvePaymentReceiptBreakdown(data)

  const systemName = settings?.system_name || "UHVHAI"
  const subName = settings?.sub_name || "United Hillcrest Village"
  const assocName =
    settings?.association_name || "Homeowners Association, Inc."
  const address = settings?.address || "Brgy. Congress 173, North Caloocan"
  const symbol = settings?.currency_symbol || "PHP"
  const channel = data.channel || "Field Collector (Cash)"
  const isGoodStanding = data.good_standing !== false
  const standingLabel = data.standing || (isGoodStanding ? "GOOD STANDING (Q)" : "LATE")

  return (
    <div
      id={id}
      className={cn(
        "w-full bg-[#fdfdf8] px-4 py-5 font-mono text-[11px] leading-relaxed text-neutral-800 shadow-sm",
        className
      )}
    >
      <div className="text-center">
        <p className="text-sm font-black tracking-widest text-neutral-900">
          {systemName}
        </p>
        {subName ? (
          <p className="text-[10px] font-semibold uppercase">{subName}</p>
        ) : null}
        {assocName ? <p className="text-[10px]">{assocName}</p> : null}
        <p className="text-[10px]">Since 1990</p>
        {address ? <p className="text-[10px]">{address}</p> : null}
        <Divider />
        <p className="text-xs font-bold tracking-[0.2em] text-neutral-900">
          OFFICIAL RECEIPT
        </p>
        <p className="text-[10px]">Monthly HOA Dues</p>
      </div>

      <Divider />
      <Row label="OR #" value={data.reference_no} strong />
      <Row label="Date" value={date} />
      <Row label="Time" value={time} />
      <Row
        label="Status"
        value={
          <span className="font-bold">*** {data.status.toUpperCase()} ***</span>
        }
      />

      <Divider />
      <Row label="Resident" value={data.residence.name} strong />
      <Row label="Reg. No." value={data.residence.registration_no} />
      <Row label="Address" value={data.residence.address || "—"} />

      <Divider />
      <p className="mb-1 text-neutral-500">
        Applicable months ({data.months.length})
      </p>
      <div className="space-y-0.5">
        {data.months.map((month) => (
          <div key={month} className="flex justify-between">
            <span>{month}</span>
            <span>{formatCurrencyLabel(perMonth, symbol)}</span>
          </div>
        ))}
      </div>
      <Row label="Period" value={data.applicable_period} />

      <Divider />
      {discount > 0 ? (
        <div className="mb-1 space-y-0.5">
          <Row label="Subtotal" value={formatCurrencyLabel(subtotal, symbol)} />
          <Row
            label={`Promo (-${promoFreeMonths} mos.)`}
            value={`-${formatCurrencyLabel(discount, symbol)}`}
          />
        </div>
      ) : null}
      <div className="flex items-center justify-between text-sm font-black text-neutral-900">
        <span>TOTAL PAID</span>
        <span>{formatCurrencyLabel(data.amount, symbol)}</span>
      </div>
      {typeof data.amount_received === "number" ? (
        <div className="mt-1 space-y-0.5">
          <Row
            label="Cash Received"
            value={formatCurrencyLabel(data.amount_received, symbol)}
          />
          <Row
            label="Change"
            value={formatCurrencyLabel(
              typeof data.change === "number"
                ? data.change
                : Math.max(0, data.amount_received - data.amount),
              symbol
            )}
            strong
          />
        </div>
      ) : null}

      <Divider />
      <Row label="Channel" value={channel} />
      <Row label="Standing" value={standingLabel} strong />
      <Row label="Collector" value={data.collector_name} strong />
      {data.notes ? <Row label="Notes" value={data.notes} /> : null}

      <Divider />
      <div className="text-center text-[10px]">
        <p className="font-semibold">Homeowner&apos;s Copy — Keep Safe</p>
        <p>Thank you for supporting UHVHAI!</p>
        <p className="mt-2 tracking-[0.3em]">||| || ||| | |||| ||</p>
        <p>{data.reference_no}</p>
      </div>

      {isGoodStanding ? (
        <>
          <div className="my-3 border-t-2 border-dashed border-neutral-500 pt-2 text-center text-[10px] font-semibold tracking-wider text-neutral-600">
            - - ✂ TEAR HERE (RAFFLE STUB) - -
          </div>
          <div className="rounded border border-dashed border-neutral-500 bg-white/80 p-2.5">
            <div className="text-center">
              <p className="text-xs font-black tracking-wider text-neutral-900">
                {systemName} EVENT RAFFLE TICKET
              </p>
              <p className="text-[9.5px] text-neutral-600">
                (Quarterly Birthday / Fiesta / Christmas)
              </p>
            </div>
            <Divider />
            <Row label="TICKET #" value={data.reference_no} strong />
            <Row label="Name" value={data.residence.name.toUpperCase()} strong />
            <Row label="DHSUD-NCR" value={data.residence.registration_no} />
            <Row label="Address" value={data.residence.address || "—"} />
            <Row label="Standing" value={`${standingLabel} ✓`} strong />
            <Row label="Date" value={date} />
            <Divider />
            <div className="text-center text-[9.5px] leading-snug text-neutral-700">
              <p className="font-semibold">
                Drop this stub at the HOA Raffle Box during sponsored HOA events.
              </p>
              <p>Valid for Good Standing (Q) members only.</p>
            </div>
          </div>
        </>
      ) : (
        <div className="mt-3 rounded border border-dashed border-neutral-400 p-2 text-center text-[9.5px] leading-snug text-neutral-600">
          <p className="font-semibold text-neutral-800">
            Good Standing Raffle Ticket Locked
          </p>
          <p>
            Settle remaining{" "}
            {data.overdue_remaining
              ? `${data.overdue_remaining} unpaid month(s)`
              : "unpaid dues"}{" "}
            to unlock your Official Receipt Raffle Ticket Stub &amp; Good
            Standing privileges.
          </p>
        </div>
      )}
    </div>
  )
}
