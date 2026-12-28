"use client"

import dynamic from "next/dynamic"
import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import {
  AlertTriangle,
  Archive,
  Car,
  CheckCircle2,
  ChevronDown,
  CirclePlus,
  CreditCard,
  Download,
  Eye,
  FileUp,
  History,
  House,
  MapPin,
  MoreHorizontal,
  Pencil,
  Power,
  ShieldAlert,
  Sparkles,
  Trash2,
  UserRound,
  X,
} from "lucide-react"
import { type ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/layout/data-table/datatable"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DisplayValue } from "@/components/ui/display-value"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { RecordSheet } from "@/components/workspace/record-sheet"
import { StatementOfAccountButton } from "@/components/workspace/statement-of-account"
import type { AccessRole, PageActionPermissions } from "@/lib/access-control"
import {
  OFFICIAL_BLOCKS,
  OFFICIAL_STREETS,
  PAYER_TYPES,
  PAYMENT_CHANNELS,
  PROPERTY_TYPES,
  type PayerType,
  type PaymentChannel,
  type PropertyType,
} from "@/lib/hoa-masterlist"
import {
  findDuplicateMatches,
  scanHouseholdDataQuality,
} from "@/lib/duplicate-detection"
import { evaluateHouseholdStanding } from "@/lib/standing"
import {
  PERMISSION_ACTION_MONTHS,
  type OwnershipType,
  type PaymentStatus,
  type ResidencePaymentRecord,
  type ResidenceRecord,
} from "@/lib/workspace"
import { requestJson } from "@/services/api-client"

const ResidenceLeafletMap = dynamic(
  () =>
    import("@/components/workspace/residence-leaflet-map").then(
      (mod) => mod.ResidenceLeafletMap
    ),
  {
    ssr: false,
    loading: () => <Skeleton className="h-80 w-full rounded-none" />,
  }
)

const DEFAULT_SUBDIVISION = "Hillcrest"
const DEFAULT_BARANGAY = "Barangay 173 NCR-Caloocan City"

type ResidenceFormValues = {
  registration_no: string
  name: string
  contact: string
  email: string
  subdivision: string
  barangay: string
  street: string
  house_number: string
  blk: string
  lot: string
  first_name: string
  middle_name: string
  last_name: string
  suffix_name: string
  no_of_residents: number
  ownership: OwnershipType
  property_type: PropertyType
  sticker_number: string
  sticker_issued_at: string
  dues_exempt: boolean
  dues_exempt_reason: string
  two_wheels: number
  four_wheels: number
  eight_wheels: number
}

const EMPTY_FORM: ResidenceFormValues = {
  registration_no: "",
  name: "",
  contact: "",
  email: "",
  subdivision: DEFAULT_SUBDIVISION,
  barangay: DEFAULT_BARANGAY,
  street: "",
  house_number: "",
  blk: "",
  lot: "",
  first_name: "",
  middle_name: "",
  last_name: "",
  suffix_name: "",
  no_of_residents: 1,
  ownership: "Owner",
  property_type: "Residential",
  sticker_number: "",
  sticker_issued_at: "",
  dues_exempt: false,
  dues_exempt_reason: "",
  two_wheels: 0,
  four_wheels: 0,
  eight_wheels: 0,
}

function parseCsvLine(line: string, delimiter = ","): string[] {
  const result: string[] = []
  let current = ""
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim())
      current = ""
    } else {
      current += ch
    }
  }
  result.push(current.trim())
  return result
}

function parseImportedResidenceText(text: string): ResidenceFormValues[] {
  const trimmed = text.trim()
  if (!trimmed) return []

  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    const parsed = JSON.parse(trimmed)
    const list = Array.isArray(parsed) ? parsed : [parsed]
    return list.map((raw: Record<string, unknown>) => {
      const first_name = String(
        raw.first_name ?? raw["First Name"] ?? ""
      ).trim()
      const middle_name = String(
        raw.middle_name ?? raw["Middle Name"] ?? ""
      ).trim()
      const last_name = String(raw.last_name ?? raw["Last Name"] ?? "").trim()
      const suffix_name = String(
        raw.suffix_name ?? raw["Suffix Name"] ?? ""
      ).trim()
      const combinedName = [first_name, middle_name, last_name, suffix_name]
        .filter(Boolean)
        .join(" ")
      const rawOwnership = String(
        raw.ownership ?? raw["Ownership"] ?? "Owner"
      ).trim()
      const ownership: OwnershipType =
        rawOwnership.toLowerCase() === "non-occupant"
          ? "Non-Occupant"
          : rawOwnership.toLowerCase() === "tenant"
            ? "Tenant"
            : "Owner"
      return {
        registration_no: String(
          raw.registration_no ??
            raw["DHSUD-NCR Registration No."] ??
            raw["Registration No"] ??
            ""
        ).trim(),
        name: String(raw.name ?? raw["Name"] ?? combinedName).trim(),
        contact: String(raw.contact ?? raw["Contact"] ?? "").trim(),
        email: String(raw.email ?? raw["Email"] ?? "").trim(),
        subdivision:
          String(raw.subdivision ?? raw["Subdivision"] ?? "").trim() ||
          DEFAULT_SUBDIVISION,
        barangay:
          String(raw.barangay ?? raw["Barangay"] ?? "").trim() ||
          DEFAULT_BARANGAY,
        street: String(raw.street ?? raw["Street"] ?? "").trim(),
        house_number: String(
          raw.house_number ?? raw["House Number"] ?? raw["House No."] ?? ""
        ).trim(),
        blk: String(raw.blk ?? raw["Blk"] ?? raw["Block"] ?? "").trim(),
        lot: String(raw.lot ?? raw["Lot"] ?? "").trim(),
        first_name:
          first_name ||
          String(raw.name ?? raw["Name"] ?? "Homeowner").trim(),
        middle_name,
        last_name: last_name || "-",
        suffix_name,
        no_of_residents:
          Number(raw.no_of_residents ?? raw["No. of Residents"] ?? 1) || 1,
        ownership,
        property_type: "Residential" as PropertyType,
        sticker_number: "",
        sticker_issued_at: "",
        dues_exempt: false,
        dues_exempt_reason: "",
        two_wheels: Number(raw.two_wheels ?? raw["2 Wheels"] ?? 0) || 0,
        four_wheels: Number(raw.four_wheels ?? raw["4 Wheels"] ?? 0) || 0,
        eight_wheels: Number(raw.eight_wheels ?? raw["8 Wheels"] ?? 0) || 0,
      }
    })
  }

  const lines = trimmed
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  if (lines.length < 2) return []

  const delimiter = lines[0].includes("\t") ? "\t" : ","
  const headers = parseCsvLine(lines[0], delimiter).map((h) =>
    h.toLowerCase().replace(/[^a-z0-9]/g, "")
  )

  const idx = (candidates: string[]) =>
    headers.findIndex((h) => candidates.includes(h))

  const regIdx = idx([
    "dshudncrregistrationno",
    "registrationno",
    "dshudregistrationno",
    "regno",
  ])
  const nameIdx = idx(["name", "fullname", "homeownerfullname"])
  const contactIdx = idx(["contact", "contactno", "phone", "mobile"])
  const emailIdx = idx(["email", "emailaddress"])
  const subIdx = idx(["subdivision"])
  const brgyIdx = idx(["barangay", "location", "address"])
  const streetIdx = idx(["street"])
  const houseNoIdx = idx(["housenumber", "houseno", "house"])
  const blkIdx = idx(["blk", "block"])
  const lotIdx = idx(["lot"])
  const firstIdx = idx(["firstname", "first"])
  const middleIdx = idx(["middlename", "middle"])
  const lastIdx = idx(["lastname", "last"])
  const suffixIdx = idx(["suffixname", "suffix"])
  const residentsIdx = idx(["noofresidents", "residents", "numberofresidents"])
  const ownershipIdx = idx(["ownership"])
  const ownerIdx = idx(["owner"])
  const nonOccIdx = idx(["nonoccupant"])
  const tenantIdx = idx(["tenant"])
  const twoWIdx = idx(["2wheels", "twowheels"])
  const fourWIdx = idx(["4wheels", "fourwheels"])
  const eightWIdx = idx(["8wheels", "eightwheels"])

  return lines.slice(1).flatMap((line) => {
    const cols = parseCsvLine(line, delimiter)
    const get = (i: number) => (i >= 0 ? (cols[i] ?? "").trim() : "")
    const registration_no = get(regIdx >= 0 ? regIdx : 0)
    if (!registration_no) return []

    const first_name = get(firstIdx)
    const middle_name = get(middleIdx)
    const last_name = get(lastIdx)
    const suffix_name = get(suffixIdx)
    const rawName = get(nameIdx)
    const derivedName = [first_name, middle_name, last_name, suffix_name]
      .filter(Boolean)
      .join(" ")
    const name = rawName || derivedName || "Homeowner"

    let ownership: OwnershipType = "Owner"
    const rawOwnership = get(ownershipIdx).toLowerCase()
    if (
      rawOwnership.includes("non") ||
      ["yes", "true", "1", "x"].includes(get(nonOccIdx).toLowerCase())
    ) {
      ownership = "Non-Occupant"
    } else if (
      rawOwnership.includes("tenant") ||
      ["yes", "true", "1", "x"].includes(get(tenantIdx).toLowerCase())
    ) {
      ownership = "Tenant"
    } else if (
      rawOwnership.includes("owner") ||
      ["yes", "true", "1", "x"].includes(get(ownerIdx).toLowerCase())
    ) {
      ownership = "Owner"
    }

    const nameParts = name.split(/\s+/).filter(Boolean)
    return [
      {
        registration_no,
        name,
        contact: get(contactIdx),
        email: get(emailIdx),
        subdivision: get(subIdx) || DEFAULT_SUBDIVISION,
        barangay: get(brgyIdx) || DEFAULT_BARANGAY,
        street: get(streetIdx),
        house_number: get(houseNoIdx),
        blk: get(blkIdx),
        lot: get(lotIdx),
        first_name: first_name || nameParts[0] || "Homeowner",
        middle_name,
        last_name:
          last_name ||
          (nameParts.length > 1 ? nameParts.slice(1).join(" ") : "-"),
        suffix_name,
        no_of_residents: Math.max(0, Number(get(residentsIdx)) || 1),
        ownership,
        property_type: "Residential" as PropertyType,
        sticker_number: "",
        sticker_issued_at: "",
        dues_exempt: false,
        dues_exempt_reason: "",
        two_wheels: Math.max(0, Number(get(twoWIdx)) || 0),
        four_wheels: Math.max(0, Number(get(fourWIdx)) || 0),
        eight_wheels: Math.max(0, Number(get(eightWIdx)) || 0),
      },
    ]
  })
}

export function CreatePaymentForm({
  residenceId,
  currentRole,
  onCreated,
  onCancel,
}: {
  residenceId: string
  currentRole: AccessRole
  onCreated: () => void
  onCancel?: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [periodFrom, setPeriodFrom] = useState<string>("January 2025")
  const [periodTo, setPeriodTo] = useState<string>("December 2026")
  const [paymentChannel, setPaymentChannel] = useState<PaymentChannel>(
    currentRole === 4 ? "Collector Terminal (Cash)" : "Office Walk-in (Cash)"
  )
  const [paidBy, setPaidBy] = useState<PayerType>("Owner")
  const [payerName, setPayerName] = useState("")
  const [status, setStatus] = useState<"Paid" | "Pending">(
    currentRole === 4 ? "Pending" : "Paid"
  )

  const applicablePeriod =
    periodFrom === periodTo ? periodFrom : `${periodFrom} to ${periodTo}`

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError("")
    const form = event.currentTarget
    const data = new FormData(form)
    try {
      await requestJson(
        "/api/residences",
        {
          method: "PATCH",
          body: JSON.stringify({
            id: residenceId,
            action: "add_payment",
            description: String(data.get("description") ?? ""),
            applicable_period: applicablePeriod,
            period_from: periodFrom,
            period_to: periodTo,
            payment_channel: paymentChannel,
            paid_by: paidBy,
            payer_name: payerName,
            amount: Number(data.get("amount") ?? 0),
            status:
              currentRole === 1
                ? status
                : currentRole <= 3
                  ? "Paid"
                  : "Pending",
            paid_at: String(data.get("paid_at") ?? ""),
            notes: String(data.get("notes") ?? ""),
          }),
        },
        "Unable to save payment record."
      )
      form.reset()
      onCreated()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save payment record."
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-3.5">
      <div className="rounded-lg border bg-muted/30 p-3 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">OR / Reference No.:</span>
          <Badge variant="outline">Auto-generated on save</Badge>
        </div>
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="text-muted-foreground">Payment Status:</span>
          {currentRole === 1 ? (
            <Badge variant={status === "Paid" ? "default" : "secondary"}>
              {status} (President choice)
            </Badge>
          ) : currentRole <= 3 ? (
            <Badge>Paid (Verified by Officer)</Badge>
          ) : (
            <Badge variant="secondary">Pending Verification by Treasurer</Badge>
          )}
        </div>
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="pay-desc">Description</Label>
        <Input
          id="pay-desc"
          name="description"
          placeholder="Monthly HOA Dues"
          defaultValue="Monthly HOA Dues"
          disabled={busy}
          required
        />
      </div>

      <div className="grid gap-2 rounded-lg border p-3">
        <div className="flex items-center justify-between gap-2">
          <Label className="text-xs font-semibold">Applicable Period</Label>
          <span className="text-[11px] font-medium text-primary">
            {applicablePeriod}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="grid gap-1">
            <Label htmlFor="pay-period-from" className="text-xs text-muted-foreground">
              From Month
            </Label>
            <select
              id="pay-period-from"
              value={periodFrom}
              onChange={(e) => setPeriodFrom(e.target.value)}
              disabled={busy}
              className="h-9 rounded-md border bg-background px-2.5 text-xs"
            >
              {PERMISSION_ACTION_MONTHS.map((month) => (
                <option key={month} value={month}>
                  {month}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-1">
            <Label htmlFor="pay-period-to" className="text-xs text-muted-foreground">
              To Month
            </Label>
            <select
              id="pay-period-to"
              value={periodTo}
              onChange={(e) => setPeriodTo(e.target.value)}
              disabled={busy}
              className="h-9 rounded-md border bg-background px-2.5 text-xs"
            >
              {PERMISSION_ACTION_MONTHS.map((month) => (
                <option key={month} value={month}>
                  {month}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="pay-channel">Payment Channel</Label>
          <select
            id="pay-channel"
            value={paymentChannel}
            onChange={(e) =>
              setPaymentChannel(e.target.value as PaymentChannel)
            }
            disabled={busy}
            className="h-9 rounded-md border bg-background px-2.5 text-xs"
          >
            {PAYMENT_CHANNELS.map((ch) => (
              <option key={ch} value={ch}>
                {ch}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="pay-paid-by">Paid By (Per-Lot Billing)</Label>
          <select
            id="pay-paid-by"
            value={paidBy}
            onChange={(e) => setPaidBy(e.target.value as PayerType)}
            disabled={busy}
            className="h-9 rounded-md border bg-background px-2.5 text-xs"
          >
            {PAYER_TYPES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="pay-payer-name">Payer Name (Optional)</Label>
        <Input
          id="pay-payer-name"
          value={payerName}
          onChange={(e) => setPayerName(e.target.value)}
          placeholder="Name of owner/tenant who paid"
          disabled={busy}
        />
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="pay-amount">Amount (PHP)</Label>
        <Input
          id="pay-amount"
          name="amount"
          type="number"
          step="0.01"
          min="1"
          placeholder="500.00"
          disabled={busy}
          required
        />
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="pay-date">Payment Date</Label>
        <Input
          id="pay-date"
          name="paid_at"
          type="date"
          defaultValue={new Date().toISOString().slice(0, 10)}
          disabled={busy}
          required
        />
      </div>

      {currentRole === 1 && (
        <div className="grid gap-1.5">
          <Label htmlFor="pay-status">Status (Root)</Label>
          <select
            id="pay-status"
            name="status"
            value={status}
            onChange={(e) =>
              setStatus(e.target.value === "Pending" ? "Pending" : "Paid")
            }
            disabled={busy}
            className="h-10 rounded-md border bg-background px-3 text-sm"
          >
            <option value="Paid">Paid</option>
            <option value="Pending">Pending</option>
          </select>
        </div>
      )}

      <div className="grid gap-1.5">
        <Label htmlFor="pay-notes">
          Notes{" "}
          {currentRole === 4 && (
            <span className="text-xs text-muted-foreground">
              (Automatically tagged: For approval by Admin)
            </span>
          )}
        </Label>
        <Input
          id="pay-notes"
          name="notes"
          defaultValue={
            currentRole === 4 ? "For approval by Admin" : ""
          }
          placeholder={
            currentRole === 4
              ? "For approval by Admin"
              : "Optional payment note"
          }
          disabled={busy}
        />
      </div>

      {error && <p className="text-xs text-destructive">{error}</p>}

      <div className="flex justify-end gap-2 pt-1">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={onCancel}
          >
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save payment"}
        </Button>
      </div>
    </form>
  )
}

export function EditPaymentDialog({
  residenceId,
  payment,
  currentRole,
  onClose,
  onSaved,
}: {
  residenceId: string
  payment: ResidencePaymentRecord
  currentRole: AccessRole
  onClose: () => void
  onSaved: () => void
}) {
  const initialMonths = (payment.applicable_period || "").split(" to ")
  const [description, setDescription] = useState(payment.description)
  const [periodFrom, setPeriodFrom] = useState<string>(
    payment.period_from || initialMonths[0] || "January 2025"
  )
  const [periodTo, setPeriodTo] = useState<string>(
    payment.period_to || initialMonths[1] || initialMonths[0] || "December 2026"
  )
  const [amount, setAmount] = useState(String(payment.amount))
  const [paidAt, setPaidAt] = useState(
    payment.paid_at || new Date().toISOString().slice(0, 10)
  )
  const [status, setStatus] = useState<PaymentStatus>(payment.status)
  const [notes, setNotes] = useState(payment.notes)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  const applicablePeriod =
    periodFrom === periodTo ? periodFrom : `${periodFrom} to ${periodTo}`

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError("")
    try {
      await requestJson(
        "/api/residences",
        {
          method: "PATCH",
          body: JSON.stringify({
            id: residenceId,
            action: "edit_payment",
            payment_id: payment.id,
            description,
            applicable_period: applicablePeriod,
            period_from: periodFrom,
            period_to: periodTo,
            amount: Number(amount),
            paid_at: paidAt,
            status: currentRole === 4 ? "Pending" : status,
            notes,
          }),
        },
        "Unable to update payment record."
      )
      onSaved()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update payment record."
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent showCloseButton={!busy} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Payment — {payment.reference_no}</DialogTitle>
          <DialogDescription>
            Update the payment details. Every edit records who edited it and
            saves the updated data in the payment logs.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-3.5">
          <div className="grid gap-1.5">
            <Label htmlFor="edit-pay-desc">Description</Label>
            <Input
              id="edit-pay-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={busy}
              required
            />
          </div>

          <div className="grid gap-2 rounded-lg border p-3">
            <div className="flex items-center justify-between gap-2">
              <Label className="text-xs font-semibold">Applicable Period</Label>
              <span className="text-[11px] font-medium text-primary">
                {applicablePeriod}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="grid gap-1">
                <Label
                  htmlFor="edit-pay-from"
                  className="text-xs text-muted-foreground"
                >
                  From Month
                </Label>
                <select
                  id="edit-pay-from"
                  value={periodFrom}
                  onChange={(e) => setPeriodFrom(e.target.value)}
                  disabled={busy}
                  className="h-9 rounded-md border bg-background px-2.5 text-xs"
                >
                  {PERMISSION_ACTION_MONTHS.map((month) => (
                    <option key={month} value={month}>
                      {month}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid gap-1">
                <Label
                  htmlFor="edit-pay-to"
                  className="text-xs text-muted-foreground"
                >
                  To Month
                </Label>
                <select
                  id="edit-pay-to"
                  value={periodTo}
                  onChange={(e) => setPeriodTo(e.target.value)}
                  disabled={busy}
                  className="h-9 rounded-md border bg-background px-2.5 text-xs"
                >
                  {PERMISSION_ACTION_MONTHS.map((month) => (
                    <option key={month} value={month}>
                      {month}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="edit-pay-amount">Amount (PHP)</Label>
              <Input
                id="edit-pay-amount"
                type="number"
                step="0.01"
                min="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                disabled={busy}
                required
              />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="edit-pay-date">Payment Date</Label>
              <Input
                id="edit-pay-date"
                type="date"
                value={paidAt}
                onChange={(e) => setPaidAt(e.target.value)}
                disabled={busy}
                required
              />
            </div>
          </div>

          {currentRole <= 3 && (
            <div className="grid gap-1.5">
              <Label htmlFor="edit-pay-status">Status</Label>
              <select
                id="edit-pay-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as PaymentStatus)}
                disabled={busy}
                className="h-10 rounded-md border bg-background px-3 text-sm"
              >
                <option value="Paid">Paid</option>
                <option value="Partially Paid">Partially Paid</option>
                <option value="Pending">Pending Verification</option>
                <option value="Declined">Declined</option>
              </select>
            </div>
          )}

          <div className="grid gap-1.5">
            <Label htmlFor="edit-pay-notes">Notes</Label>
            <Input
              id="edit-pay-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional payment note"
              disabled={busy}
            />
          </div>

          {error && <p className="text-xs text-destructive">{error}</p>}

          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function PaymentLogsList({
  payment,
}: {
  payment: ResidencePaymentRecord
}) {
  return (
    <div className="grid gap-4">
      <div className="grid gap-3 rounded-xl border bg-muted/20 p-4 sm:grid-cols-2">
        <div>
          <p className="text-xs text-muted-foreground">Created by</p>
          <p className="mt-0.5 text-sm font-semibold">{payment.added_by}</p>
          {payment.created_at ? (
            <p className="text-xs text-muted-foreground">
              {new Date(payment.created_at).toLocaleString("en-PH", {
                timeZone: "Asia/Manila",
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </p>
          ) : null}
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Last edited by</p>
          <p className="mt-0.5 text-sm font-semibold">
            {payment.updated_by || "Not edited yet"}
          </p>
          {payment.updated_at ? (
            <p className="text-xs text-muted-foreground">
              {new Date(payment.updated_at).toLocaleString("en-PH", {
                timeZone: "Asia/Manila",
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-3">
        {payment.logs.map((entry) => (
          <div key={entry.id} className="rounded-xl border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5">
              <div className="flex items-center gap-2">
                <Badge
                  variant={entry.action === "Created" ? "default" : "secondary"}
                >
                  {entry.action}
                </Badge>
                <span className="text-xs font-semibold">
                  By {entry.actor_name}
                </span>
              </div>
              <span className="text-xs text-muted-foreground">
                {entry.created_at
                  ? new Date(entry.created_at).toLocaleString("en-PH", {
                      timeZone: "Asia/Manila",
                      dateStyle: "medium",
                      timeStyle: "short",
                    })
                  : "—"}
              </span>
            </div>

            <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <span className="text-muted-foreground">Description: </span>
                <span className="font-medium">
                  {entry.previous_data &&
                  entry.previous_data.description !== entry.data.description
                    ? `${entry.previous_data.description} → ${entry.data.description}`
                    : entry.data.description}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground">
                  Applicable Period:{" "}
                </span>
                <span className="font-medium">
                  {entry.previous_data &&
                  entry.previous_data.applicable_period !==
                    entry.data.applicable_period
                    ? `${entry.previous_data.applicable_period || "—"} → ${entry.data.applicable_period || "—"}`
                    : entry.data.applicable_period || "—"}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground">Amount: </span>
                <span className="font-semibold">
                  {entry.previous_data &&
                  entry.previous_data.amount !== entry.data.amount
                    ? `PHP ${entry.previous_data.amount.toLocaleString("en-PH", { minimumFractionDigits: 2 })} → PHP ${entry.data.amount.toLocaleString("en-PH", { minimumFractionDigits: 2 })}`
                    : `PHP ${entry.data.amount.toLocaleString("en-PH", { minimumFractionDigits: 2 })}`}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground">Date: </span>
                <span className="font-medium">
                  {entry.previous_data &&
                  entry.previous_data.paid_at !== entry.data.paid_at
                    ? `${entry.previous_data.paid_at || "—"} → ${entry.data.paid_at || "—"}`
                    : entry.data.paid_at || "—"}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground">Status: </span>
                <span className="font-medium">
                  {entry.previous_data &&
                  entry.previous_data.status !== entry.data.status
                    ? `${entry.previous_data.status} → ${entry.data.status}`
                    : entry.data.status}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground">Notes: </span>
                <span className="font-medium">
                  {entry.previous_data &&
                  entry.previous_data.notes !== entry.data.notes
                    ? `${entry.previous_data.notes || "—"} → ${entry.data.notes || "—"}`
                    : entry.data.notes || "—"}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function PaymentHistoryTable({
  residence,
  currentRole,
  canEdit = true,
  onRefresh,
}: {
  residence: ResidenceRecord
  currentRole: AccessRole
  canEdit?: boolean
  onRefresh: () => void
}) {
  const [approvingId, setApprovingId] = useState<string | null>(null)
  const [editingPayment, setEditingPayment] =
    useState<ResidencePaymentRecord | null>(null)
  const [logsPayment, setLogsPayment] =
    useState<ResidencePaymentRecord | null>(null)
  const isFinanceOfficer = currentRole === 1 || currentRole === 3
  const canEditPayment = isFinanceOfficer && canEdit
  const canApprove = isFinanceOfficer && canEdit

  async function approvePayment(paymentId: string) {
    if (approvingId) return
    setApprovingId(paymentId)
    try {
      await requestJson(
        "/api/residences",
        {
          method: "PATCH",
          body: JSON.stringify({
            id: residence.id,
            action: "approve_payment",
            payment_id: paymentId,
          }),
        },
        "Unable to approve payment."
      )
      onRefresh()
    } finally {
      setApprovingId(null)
    }
  }

  return (
    <>
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full min-w-[820px] text-sm">
          <thead>
            <tr className="border-b bg-muted/40 text-left">
              <th className="p-3 font-medium">OR / Reference No.</th>
              <th className="p-3 font-medium">Description</th>
              <th className="p-3 font-medium">Applicable Period</th>
              <th className="p-3 font-medium">Amount</th>
              <th className="p-3 font-medium">Date</th>
              <th className="p-3 font-medium">Status</th>
              <th className="p-3 font-medium">Notes</th>
              <th className="p-3 font-medium">Created / Edited by</th>
              <th className="p-3 font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {residence.payments.length === 0 ? (
              <tr>
                <td
                  colSpan={9}
                  className="p-6 text-center text-muted-foreground"
                >
                  No payment records recorded for this residence yet.
                </td>
              </tr>
            ) : (
              residence.payments.map((payment) => (
                <tr key={payment.id} className="border-b last:border-b-0">
                  <td className="p-3 font-mono text-xs font-medium text-primary">
                    {payment.reference_no}
                  </td>
                  <td className="p-3 text-sm">{payment.description}</td>
                  <td className="p-3 text-xs text-muted-foreground">
                    {payment.applicable_period || "—"}
                  </td>
                  <td className="p-3 font-mono text-sm font-medium">
                    PHP{" "}
                    {payment.amount.toLocaleString("en-PH", {
                      minimumFractionDigits: 2,
                    })}
                  </td>
                  <td className="p-3 text-xs whitespace-nowrap text-muted-foreground">
                    {payment.paid_at || "—"}
                  </td>
                  <td className="p-3">
                    <Badge
                      variant={
                        payment.status === "Paid" ? "default" : "secondary"
                      }
                    >
                      {payment.status}
                    </Badge>
                  </td>
                  <td className="p-3 text-xs text-muted-foreground">
                    {payment.notes ||
                      (payment.status === "Pending"
                        ? "For approval by Admin"
                        : "—")}
                  </td>
                  <td className="p-3 text-xs">
                    <div>
                      <span className="text-muted-foreground">Added: </span>
                      <span>{payment.added_by}</span>
                    </div>
                    {payment.updated_by && (
                      <div className="text-muted-foreground">
                        Edited: {payment.updated_by}
                      </div>
                    )}
                  </td>
                  <td className="p-3">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Actions for ${payment.reference_no}`}
                        >
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-full">
                        <DropdownMenuGroup>
                          <DropdownMenuLabel className="text-muted-foreground">
                            Menu
                          </DropdownMenuLabel>
                          {canEditPayment && (
                            <DropdownMenuItem
                              onClick={() => setEditingPayment(payment)}
                            >
                              <Pencil /> Edit payment
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            onClick={() => setLogsPayment(payment)}
                          >
                            <History /> Payment logs ({payment.logs.length})
                          </DropdownMenuItem>
                          {canApprove && payment.status === "Pending" && (
                            <DropdownMenuItem
                              disabled={approvingId === payment.id}
                              onClick={() => approvePayment(payment.id)}
                            >
                              <CheckCircle2 className="text-emerald-600" />
                              {approvingId === payment.id
                                ? "Approving…"
                                : "Approve payment"}
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuGroup>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {editingPayment && (
        <EditPaymentDialog
          residenceId={residence.id}
          payment={editingPayment}
          currentRole={currentRole}
          onClose={() => setEditingPayment(null)}
          onSaved={() => {
            setEditingPayment(null)
            onRefresh()
          }}
        />
      )}

      {logsPayment && (
        <Dialog open onOpenChange={(open) => !open && setLogsPayment(null)}>
          <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                Payment Logs — {logsPayment.reference_no}
              </DialogTitle>
              <DialogDescription>
                Shows who created and who edited this payment record, along with
                the data recorded on each edit.
              </DialogDescription>
            </DialogHeader>
            <PaymentLogsList payment={logsPayment} />
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}

function PaymentRecordDialog({
  residence,
  currentRole,
  canCreatePayment,
  onClose,
  onRefresh,
}: {
  residence: ResidenceRecord
  currentRole: AccessRole
  canCreatePayment: boolean
  onClose: () => void
  onRefresh: () => void
}) {
  const [showCreateAside, setShowCreateAside] = useState(false)

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className={`max-h-[90dvh] overflow-y-auto ${
          showCreateAside ? "sm:max-w-5xl" : "sm:max-w-3xl"
        }`}
      >
        <DialogHeader className="pr-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <DialogTitle>
                Payment Record — {residence.registration_no}
              </DialogTitle>
              <DialogDescription>
                Payment history for {residence.name} ({residence.subdivision},{" "}
                {residence.barangay}).
              </DialogDescription>
            </div>
            {canCreatePayment && (
              <Button
                type="button"
                size="sm"
                variant={showCreateAside ? "outline" : "default"}
                onClick={() => setShowCreateAside((prev) => !prev)}
              >
                {showCreateAside ? (
                  <>
                    <X /> Hide form
                  </>
                ) : (
                  <>
                    <CirclePlus /> Create payment
                  </>
                )}
              </Button>
            )}
          </div>
        </DialogHeader>

        <div
          className={`grid gap-4 ${
            showCreateAside ? "lg:grid-cols-[1fr_340px]" : "grid-cols-1"
          }`}
        >
          <div className="min-w-0">
            <PaymentHistoryTable
              residence={residence}
              currentRole={currentRole}
              onRefresh={onRefresh}
            />
          </div>

          {showCreateAside && (
            <aside className="rounded-xl border bg-card p-4 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <h4 className="text-sm font-semibold">Create Payment</h4>
                <Badge variant="outline">Aside Form</Badge>
              </div>
              <CreatePaymentForm
                residenceId={residence.id}
                currentRole={currentRole}
                onCreated={() => {
                  onRefresh()
                }}
                onCancel={() => setShowCreateAside(false)}
              />
            </aside>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function ResidenceDetailsView({
  residence,
  currentRole,
  permissions,
  onRefresh,
}: {
  residence: ResidenceRecord
  currentRole: AccessRole
  permissions?: PageActionPermissions
  onRefresh: () => void
}) {
  const canViewAuditLogs = currentRole <= 3
  const canCreatePayment =
    permissions === undefined || permissions.canAdd || permissions.canEdit
  const canEditMap = permissions === undefined || permissions.canEdit
  const [addPaymentDialogOpen, setAddPaymentDialogOpen] = useState(false)

  // Map form state
  const [mapForm, setMapForm] = useState({
    block: residence.blk || residence.map_info?.block || "",
    lot: residence.lot || residence.map_info?.lot || "",
    phase: residence.street || residence.map_info?.phase || "",
    latitude: residence.map_info?.latitude ?? "14.7566",
    longitude: residence.map_info?.longitude ?? "121.0442",
    notes: residence.map_info?.notes ?? "",
  })
  const [mapBusy, setMapBusy] = useState(false)
  const [mapMessage, setMapMessage] = useState("")
  const [mapError, setMapError] = useState("")

  async function saveMapInfo(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (mapBusy) return
    setMapBusy(true)
    setMapError("")
    setMapMessage("")
    try {
      await requestJson(
        "/api/residences",
        {
          method: "PATCH",
          body: JSON.stringify({
            id: residence.id,
            action: "update_map",
            ...mapForm,
          }),
        },
        "Unable to update residence map."
      )
      setMapMessage("Residence map details saved.")
      onRefresh()
    } catch (err) {
      setMapError(
        err instanceof Error ? err.message : "Unable to update residence map."
      )
    } finally {
      setMapBusy(false)
    }
  }

  const mapSubtitle = [
    mapForm.block ? `Block ${mapForm.block}` : "",
    mapForm.lot ? `Lot ${mapForm.lot}` : "",
    mapForm.phase,
    residence.subdivision,
    residence.barangay,
  ]
    .filter(Boolean)
    .join(", ")

  const standing = evaluateHouseholdStanding(residence)

  return (
    <div className="mb-4 grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-muted/20 p-5">
        <div className="min-w-0">
          <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
            DHSUD-NCR Registration No.
          </p>
          <h3 className="mt-0.5 text-xl font-bold break-words text-primary">
            {residence.registration_no}
          </h3>
          <p className="mt-1 text-sm font-medium">{residence.name}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Added by:{" "}
            <span className="font-medium text-foreground">
              {residence.added_by}
            </span>
            {residence.property_type ? ` · ${residence.property_type}` : ""}
            {residence.sticker_number
              ? ` · Gate Sticker #${residence.sticker_number}`
              : ""}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <Badge variant={standing.badgeVariant}>{standing.standing}</Badge>
            <Badge variant={standing.voting ? "secondary" : "destructive"}>
              Voting: {standing.voting ? "Yes" : "No"}
            </Badge>
            <Badge variant={standing.candidacy ? "secondary" : "destructive"}>
              Candidacy: {standing.candidacy ? "Yes" : "No"}
            </Badge>
            <Badge
              variant={
                standing.facilityUse === "Eligible"
                  ? "secondary"
                  : "destructive"
              }
            >
              Facility: {standing.facilityUse}
            </Badge>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatementOfAccountButton residence={residence} />
          {canCreatePayment && (
            <Button
              type="button"
              size="sm"
              onClick={() => setAddPaymentDialogOpen(true)}
            >
              <CirclePlus /> Add payment
            </Button>
          )}
          <Badge variant="secondary">{residence.ownership}</Badge>
          <Badge variant={residence.active ? "default" : "secondary"}>
            {residence.active ? "Active" : "Inactive"}
          </Badge>
        </div>
      </div>

      {addPaymentDialogOpen && (
        <Dialog
          open
          onOpenChange={(open) => !open && setAddPaymentDialogOpen(false)}
        >
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Add Payment Record</DialogTitle>
              <DialogDescription>
                Create a payment record for{" "}
                <span className="font-medium text-foreground">
                  {residence.registration_no}
                </span>{" "}
                ({residence.name}).
              </DialogDescription>
            </DialogHeader>
            <CreatePaymentForm
              residenceId={residence.id}
              currentRole={currentRole}
              onCreated={() => {
                setAddPaymentDialogOpen(false)
                onRefresh()
              }}
              onCancel={() => setAddPaymentDialogOpen(false)}
            />
          </DialogContent>
        </Dialog>
      )}

      <Tabs defaultValue="resident-details" className="w-full gap-4">
        <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 p-1 sm:w-fit">
          <TabsTrigger
            value="resident-details"
            className="px-3 py-1.5 text-xs sm:text-sm"
          >
            <House className="size-3.5" />
            <span>Resident Details</span>
          </TabsTrigger>
          <TabsTrigger
            value="payment-record"
            className="px-3 py-1.5 text-xs sm:text-sm"
          >
            <CreditCard className="size-3.5" />
            <span>Payment Record</span>
          </TabsTrigger>
          <TabsTrigger
            value="residence-map"
            className="px-3 py-1.5 text-xs sm:text-sm"
          >
            <MapPin className="size-3.5" />
            <span>Residence Map</span>
          </TabsTrigger>
          {canViewAuditLogs && (
            <TabsTrigger
              value="logs"
              className="px-3 py-1.5 text-xs sm:text-sm"
            >
              <History className="size-3.5" />
              <span>Change History</span>
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="resident-details">
          <div className="grid gap-4 md:grid-cols-2">
            <section className="rounded-xl border p-5">
              <h4 className="mb-4 flex items-center gap-2 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                <House className="size-4" />
                Residence Details
              </h4>
              <dl className="grid gap-3 sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-muted-foreground">
                    DHSUD-NCR Registration No.:
                  </dt>
                  <dd className="mt-0.5 font-medium break-words">
                    <DisplayValue value={residence.registration_no} />
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Name:</dt>
                  <dd className="mt-0.5 font-medium break-words">
                    <DisplayValue value={residence.name} />
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Contact:</dt>
                  <dd className="mt-0.5 font-medium break-words">
                    <DisplayValue value={residence.contact} />
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Email:</dt>
                  <dd className="mt-0.5 font-medium break-words">
                    <DisplayValue value={residence.email} />
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Subdivision:</dt>
                  <dd className="mt-0.5 font-medium break-words">
                    <DisplayValue value={residence.subdivision} />
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Barangay:</dt>
                  <dd className="mt-0.5 font-medium break-words">
                    <DisplayValue value={residence.barangay} />
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Street:</dt>
                  <dd className="mt-0.5 font-medium break-words">
                    <DisplayValue value={residence.street} />
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">
                    House Number:
                  </dt>
                  <dd className="mt-0.5 font-medium break-words">
                    <DisplayValue value={residence.house_number} />
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Blk:</dt>
                  <dd className="mt-0.5 font-medium break-words">
                    <DisplayValue value={residence.blk} />
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Lot:</dt>
                  <dd className="mt-0.5 font-medium break-words">
                    <DisplayValue value={residence.lot} />
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">
                    No. of Residents:
                  </dt>
                  <dd className="mt-0.5 font-medium">
                    {residence.no_of_residents}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Added by:</dt>
                  <dd className="mt-0.5 font-medium break-words">
                    <DisplayValue value={residence.added_by} />
                  </dd>
                </div>
              </dl>
            </section>

            <section className="rounded-xl border p-5">
              <h4 className="mb-4 flex items-center gap-2 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                <UserRound className="size-4" />
                Homeowner Fullname
              </h4>
              <dl className="grid gap-3 sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-muted-foreground">First Name:</dt>
                  <dd className="mt-0.5 font-medium break-words">
                    <DisplayValue value={residence.first_name} />
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Middle Name:</dt>
                  <dd className="mt-0.5 font-medium break-words">
                    <DisplayValue value={residence.middle_name} />
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Last Name:</dt>
                  <dd className="mt-0.5 font-medium break-words">
                    <DisplayValue value={residence.last_name} />
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Suffix Name:</dt>
                  <dd className="mt-0.5 font-medium break-words">
                    <DisplayValue value={residence.suffix_name} />
                  </dd>
                </div>
              </dl>
            </section>

            <section className="rounded-xl border p-5">
              <h4 className="mb-4 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                Ownership
              </h4>
              <dl className="grid grid-cols-3 gap-3">
                <div className="rounded-lg border bg-muted/20 p-3">
                  <dt className="text-xs text-muted-foreground">Owner:</dt>
                  <dd className="mt-1 font-semibold">
                    {residence.owner ? "Yes" : "No"}
                  </dd>
                </div>
                <div className="rounded-lg border bg-muted/20 p-3">
                  <dt className="text-xs text-muted-foreground">
                    Non-Occupant:
                  </dt>
                  <dd className="mt-1 font-semibold">
                    {residence.non_occupant ? "Yes" : "No"}
                  </dd>
                </div>
                <div className="rounded-lg border bg-muted/20 p-3">
                  <dt className="text-xs text-muted-foreground">Tenant:</dt>
                  <dd className="mt-1 font-semibold">
                    {residence.tenant ? "Yes" : "No"}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="rounded-xl border p-5">
              <h4 className="mb-4 flex items-center gap-2 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                <Car className="size-4" />
                Residents Vehicle
              </h4>
              <dl className="grid grid-cols-3 gap-3">
                <div className="rounded-lg border bg-muted/20 p-3">
                  <dt className="text-xs text-muted-foreground">2 Wheels:</dt>
                  <dd className="mt-1 text-lg font-bold">
                    {residence.two_wheels}
                  </dd>
                </div>
                <div className="rounded-lg border bg-muted/20 p-3">
                  <dt className="text-xs text-muted-foreground">4 Wheels:</dt>
                  <dd className="mt-1 text-lg font-bold">
                    {residence.four_wheels}
                  </dd>
                </div>
                <div className="rounded-lg border bg-muted/20 p-3">
                  <dt className="text-xs text-muted-foreground">8 Wheels:</dt>
                  <dd className="mt-1 text-lg font-bold">
                    {residence.eight_wheels}
                  </dd>
                </div>
              </dl>
            </section>
          </div>
        </TabsContent>

        <TabsContent value="payment-record" className="grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-semibold">Payment History</h4>
              <p className="text-xs text-muted-foreground">
                OR / Reference numbers are generated automatically when creating
                a payment.
              </p>
            </div>
            {canCreatePayment && (
              <Button
                type="button"
                size="sm"
                onClick={() => setAddPaymentDialogOpen(true)}
              >
                <CirclePlus /> Add payment record
              </Button>
            )}
          </div>

          <PaymentHistoryTable
            residence={residence}
            currentRole={currentRole}
            canEdit={permissions === undefined || permissions.canEdit}
            onRefresh={onRefresh}
          />
        </TabsContent>

        <TabsContent value="residence-map" className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-xl border p-5">
            <h4 className="mb-3 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
              Residence Map Location (Leaflet)
            </h4>
            <p className="mb-3 text-xs text-muted-foreground">
              Click anywhere on the Leaflet map or drag the house marker to set
              the exact coordinates.
            </p>
            <form onSubmit={saveMapInfo} className="grid gap-3 sm:grid-cols-3">
              <div className="grid gap-1">
                <Label htmlFor="map-block">Block</Label>
                <Input
                  id="map-block"
                  value={mapForm.block}
                  onChange={(e) =>
                    setMapForm((m) => ({ ...m, block: e.target.value }))
                  }
                  placeholder="e.g. Block 5"
                  disabled={mapBusy}
                />
              </div>
              <div className="grid gap-1">
                <Label htmlFor="map-lot">Lot</Label>
                <Input
                  id="map-lot"
                  value={mapForm.lot}
                  onChange={(e) =>
                    setMapForm((m) => ({ ...m, lot: e.target.value }))
                  }
                  placeholder="e.g. Lot 12"
                  disabled={mapBusy}
                />
              </div>
              <div className="grid gap-1">
                <Label htmlFor="map-phase">Phase / Street</Label>
                <Input
                  id="map-phase"
                  value={mapForm.phase}
                  onChange={(e) =>
                    setMapForm((m) => ({ ...m, phase: e.target.value }))
                  }
                  placeholder="e.g. Phase 1"
                  disabled={mapBusy}
                />
              </div>
              <div className="grid gap-1 sm:col-span-1">
                <Label htmlFor="map-lat">Latitude</Label>
                <Input
                  id="map-lat"
                  value={mapForm.latitude}
                  onChange={(e) =>
                    setMapForm((m) => ({ ...m, latitude: e.target.value }))
                  }
                  placeholder="14.7566"
                  disabled={mapBusy}
                />
              </div>
              <div className="grid gap-1 sm:col-span-2">
                <Label htmlFor="map-lng">Longitude</Label>
                <Input
                  id="map-lng"
                  value={mapForm.longitude}
                  onChange={(e) =>
                    setMapForm((m) => ({ ...m, longitude: e.target.value }))
                  }
                  placeholder="121.0442"
                  disabled={mapBusy}
                />
              </div>
              <div className="grid gap-1 sm:col-span-3">
                <Label htmlFor="map-notes">Landmark / Notes</Label>
                <Input
                  id="map-notes"
                  value={mapForm.notes}
                  onChange={(e) =>
                    setMapForm((m) => ({ ...m, notes: e.target.value }))
                  }
                  placeholder="Near clubhouse / corner street"
                  disabled={mapBusy}
                />
              </div>
              <div className="flex items-center justify-between gap-2 sm:col-span-3">
                <div>
                  {mapError && (
                    <p className="text-xs text-destructive">{mapError}</p>
                  )}
                  {mapMessage && (
                    <p className="text-xs text-primary">{mapMessage}</p>
                  )}
                </div>
                {canEditMap && (
                  <Button type="submit" size="sm" disabled={mapBusy}>
                    {mapBusy ? "Saving…" : "Save map details"}
                  </Button>
                )}
              </div>
            </form>
          </section>

          <section className="overflow-hidden rounded-xl border bg-muted/20">
            <div className="flex items-center justify-between border-b px-4 py-2.5 text-xs font-medium">
              <span className="truncate">{mapSubtitle}</span>
              <span className="ml-2 shrink-0 font-mono text-[11px] text-muted-foreground">
                {mapForm.latitude}, {mapForm.longitude}
              </span>
            </div>
            <ResidenceLeafletMap
              latitude={mapForm.latitude}
              longitude={mapForm.longitude}
              title={`${residence.registration_no} · ${residence.name}`}
              subtitle={mapSubtitle}
              onSelectLocation={(lat, lng) => {
                setMapForm((current) => ({
                  ...current,
                  latitude: lat,
                  longitude: lng,
                }))
                setMapMessage("")
              }}
            />
          </section>
        </TabsContent>

        {canViewAuditLogs && (
          <TabsContent value="logs">
            <section className="overflow-x-auto rounded-xl border">
              <div className="border-b bg-muted/30 px-4 py-3">
                <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Household Change History &amp; Audit Trail
                </p>
              </div>
              <table className="w-full min-w-[600px] text-sm">
                <thead>
                  <tr className="border-b bg-muted/40 text-left">
                    <th className="p-3 font-medium">Date & Time (PHT)</th>
                    <th className="p-3 font-medium">Action</th>
                    <th className="p-3 font-medium">Details</th>
                    <th className="p-3 font-medium">Performed by</th>
                  </tr>
                </thead>
                <tbody>
                  {residence.logs.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="p-6 text-center text-muted-foreground"
                      >
                        No audit logs recorded yet.
                      </td>
                    </tr>
                  ) : (
                    residence.logs.map((entry) => (
                      <tr
                        key={entry.id}
                        className="border-b last:border-b-0"
                      >
                        <td className="p-3 whitespace-nowrap text-xs text-muted-foreground">
                          {entry.created_at
                            ? new Date(entry.created_at).toLocaleString(
                                "en-PH",
                                {
                                  timeZone: "Asia/Manila",
                                  dateStyle: "medium",
                                  timeStyle: "short",
                                }
                              )
                            : "—"}
                        </td>
                        <td className="p-3 font-medium">
                          <Badge variant="outline">{entry.action}</Badge>
                        </td>
                        <td className="p-3">{entry.details}</td>
                        <td className="p-3 text-muted-foreground">
                          {entry.actor_name}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </section>
          </TabsContent>
        )}
      </Tabs>
    </div>
  )
}

function ResidenceFormDialog({
  title,
  description,
  initial,
  recordId,
  existingResidences = [],
  onClose,
  onSaved,
}: {
  title: string
  description: string
  initial: ResidenceFormValues
  recordId?: string
  existingResidences?: ResidenceRecord[]
  onClose: () => void
  onSaved: () => void
}) {
  const [form, setForm] = useState<ResidenceFormValues>(initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [allowSimilarOverride, setAllowSimilarOverride] = useState(false)

  const duplicateMatches = useMemo(() => {
    if (
      !form.registration_no.trim() &&
      !form.first_name.trim() &&
      !form.last_name.trim() &&
      !form.street.trim()
    ) {
      return []
    }
    return findDuplicateMatches(form, existingResidences, recordId)
  }, [form, existingResidences, recordId])

  const hasExactDuplicate = duplicateMatches.some(
    (m) => m.severity === "exact"
  )
  const hasHighDuplicate = duplicateMatches.some((m) => m.severity === "high")

  function updateField<K extends keyof ResidenceFormValues>(
    key: K,
    value: ResidenceFormValues[K]
  ) {
    setAllowSimilarOverride(false)
    setForm((prev) => {
      const next = { ...prev, [key]: value }
      if (
        ["first_name", "middle_name", "last_name", "suffix_name"].includes(key)
      ) {
        const autoName = [
          next.first_name,
          next.middle_name,
          next.last_name,
          next.suffix_name,
        ]
          .filter(Boolean)
          .join(" ")
        next.name = autoName
      }
      return next
    })
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setError("")

    if (!form.street.trim()) {
      setError("Please select one of the 22 official streets.")
      return
    }
    const hasBlk = Boolean(form.blk.trim())
    const hasLot = Boolean(form.lot.trim())
    const hasHouse = Boolean(form.house_number.trim())
    if ((hasBlk && !hasLot) || (!hasBlk && hasLot)) {
      setError("Enter both Block and Lot numbers (incomplete Block/Lot pair).")
      return
    }
    if (!hasHouse && !(hasBlk && hasLot)) {
      setError(
        "Enter either Block & Lot or a House Number so the household address is complete."
      )
      return
    }
    if (!recordId && hasExactDuplicate) {
      setError(
        "Exact duplicate detected. Resolve the duplicate record before saving."
      )
      return
    }
    if (!recordId && hasHighDuplicate && !allowSimilarOverride) {
      setError(
        "Potential duplicate detected. Please review the match below or check the override box to confirm this is a distinct household."
      )
      return
    }

    setBusy(true)
    try {
      await requestJson(
        "/api/residences",
        {
          method: recordId ? "PATCH" : "POST",
          body: JSON.stringify(
            recordId
              ? { id: recordId, ...form }
              : { ...form, allow_similar_override: allowSimilarOverride }
          ),
        },
        "Unable to save household record."
      )
      onSaved()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save household record."
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent
        showCloseButton={!busy}
        className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl"
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="grid gap-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5 sm:col-span-2">
              <Label htmlFor="res-reg-no">
                DHSUD-NCR Registration No. (Primary)
              </Label>
              <Input
                id="res-reg-no"
                value={form.registration_no}
                onChange={(e) => updateField("registration_no", e.target.value)}
                placeholder="e.g. DHSUD-NCR-2026-0001"
                disabled={busy}
                required
              />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="res-subdivision">Subdivision</Label>
              <Input
                id="res-subdivision"
                value={form.subdivision}
                onChange={(e) => updateField("subdivision", e.target.value)}
                disabled={busy}
                required
              />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="res-barangay">Barangay / City</Label>
              <Input
                id="res-barangay"
                value={form.barangay}
                onChange={(e) => updateField("barangay", e.target.value)}
                disabled={busy}
                required
              />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="res-street">
                Street (22 Official Streets){" "}
                <span className="text-destructive">*</span>
              </Label>
              <select
                id="res-street"
                value={form.street}
                onChange={(e) => updateField("street", e.target.value)}
                disabled={busy}
                required
                className="h-10 rounded-md border bg-background px-3 text-sm"
              >
                <option value="">Select street…</option>
                {form.street &&
                  !(OFFICIAL_STREETS as readonly string[]).includes(
                    form.street
                  ) && <option value={form.street}>{form.street}</option>}
                {OFFICIAL_STREETS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="res-house-no">House Number</Label>
              <Input
                id="res-house-no"
                value={form.house_number}
                onChange={(e) => updateField("house_number", e.target.value)}
                placeholder="e.g. 12"
                disabled={busy}
              />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="res-blk">Block (1–23)</Label>
              <select
                id="res-blk"
                value={form.blk}
                onChange={(e) => updateField("blk", e.target.value)}
                disabled={busy}
                className="h-10 rounded-md border bg-background px-3 text-sm"
              >
                <option value="">Select block…</option>
                {form.blk && !OFFICIAL_BLOCKS.includes(form.blk) && (
                  <option value={form.blk}>Block {form.blk}</option>
                )}
                {OFFICIAL_BLOCKS.map((b) => (
                  <option key={b} value={b}>
                    Block {b}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="res-lot">Lot</Label>
              <Input
                id="res-lot"
                value={form.lot}
                onChange={(e) => updateField("lot", e.target.value)}
                placeholder="e.g. 10"
                disabled={busy}
              />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="res-property-type">Property Classification</Label>
              <select
                id="res-property-type"
                value={form.property_type}
                onChange={(e) =>
                  updateField("property_type", e.target.value as PropertyType)
                }
                disabled={busy}
                className="h-10 rounded-md border bg-background px-3 text-sm"
              >
                {PROPERTY_TYPES.map((pt) => (
                  <option key={pt} value={pt}>
                    {pt}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="res-sticker">
                Gate Sticker # (UHVHAI MEMBER NUMBER 001+)
              </Label>
              <Input
                id="res-sticker"
                value={form.sticker_number}
                onChange={(e) => updateField("sticker_number", e.target.value)}
                placeholder="e.g. 001 (Good Standing only)"
                disabled={busy}
              />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="res-sticker-date">Sticker Date Issued</Label>
              <Input
                id="res-sticker-date"
                type="date"
                value={form.sticker_issued_at}
                onChange={(e) =>
                  updateField("sticker_issued_at", e.target.value)
                }
                disabled={busy}
              />
            </div>

            <div className="grid gap-1.5 sm:col-span-2">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={form.dues_exempt}
                  onChange={(e) => updateField("dues_exempt", e.target.checked)}
                  disabled={busy}
                />
                <span>
                  Board-Approved Dues Exemption (Optional — stays Good Standing)
                </span>
              </label>
              {form.dues_exempt && (
                <Input
                  value={form.dues_exempt_reason}
                  onChange={(e) =>
                    updateField("dues_exempt_reason", e.target.value)
                  }
                  placeholder="Reason (e.g. Board-approved exemption)"
                  disabled={busy}
                />
              )}
            </div>
          </div>

          <div className="grid gap-3 rounded-xl border p-4">
            <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Homeowner Fullname
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="res-first-name">First Name</Label>
                <Input
                  id="res-first-name"
                  value={form.first_name}
                  onChange={(e) => updateField("first_name", e.target.value)}
                  placeholder="First Name"
                  disabled={busy}
                  required
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="res-middle-name">Middle Name</Label>
                <Input
                  id="res-middle-name"
                  value={form.middle_name}
                  onChange={(e) => updateField("middle_name", e.target.value)}
                  placeholder="Middle Name"
                  disabled={busy}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="res-last-name">Last Name</Label>
                <Input
                  id="res-last-name"
                  value={form.last_name}
                  onChange={(e) => updateField("last_name", e.target.value)}
                  placeholder="Last Name"
                  disabled={busy}
                  required
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="res-suffix-name">Suffix Name</Label>
                <Input
                  id="res-suffix-name"
                  value={form.suffix_name}
                  onChange={(e) => updateField("suffix_name", e.target.value)}
                  placeholder="Jr., Sr., III"
                  disabled={busy}
                />
              </div>
              <div className="grid gap-1.5 sm:col-span-2">
                <Label htmlFor="res-name">Name (Full Display Name)</Label>
                <Input
                  id="res-name"
                  value={form.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  placeholder="Homeowner Full Name"
                  disabled={busy}
                  required
                />
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="grid gap-1.5">
              <Label htmlFor="res-contact">Contact</Label>
              <Input
                id="res-contact"
                value={form.contact}
                onChange={(e) => updateField("contact", e.target.value)}
                placeholder="0917XXXXXXX"
                disabled={busy}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="res-email">Email</Label>
              <Input
                id="res-email"
                type="email"
                value={form.email}
                onChange={(e) => updateField("email", e.target.value)}
                placeholder="homeowner@example.com"
                disabled={busy}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="res-count">No. of Residents</Label>
              <Input
                id="res-count"
                type="number"
                min={0}
                value={form.no_of_residents}
                onChange={(e) =>
                  updateField("no_of_residents", Number(e.target.value) || 0)
                }
                disabled={busy}
                required
              />
            </div>
          </div>

          <div className="grid gap-3 rounded-xl border p-4">
            <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Ownership
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(["Owner", "Non-Occupant", "Tenant"] as OwnershipType[]).map(
                (option) => {
                  const selected = form.ownership === option
                  return (
                    <button
                      key={option}
                      type="button"
                      disabled={busy}
                      onClick={() => updateField("ownership", option)}
                      className={`rounded-lg border px-3 py-2.5 text-xs font-medium transition-colors ${
                        selected
                          ? "border-primary bg-primary/10 text-primary"
                          : "text-muted-foreground hover:bg-muted"
                      }`}
                    >
                      {option}
                    </button>
                  )
                }
              )}
            </div>
          </div>

          <div className="grid gap-3 rounded-xl border p-4">
            <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Residents Vehicle
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="grid gap-1.5">
                <Label htmlFor="res-2w">2 Wheels</Label>
                <Input
                  id="res-2w"
                  type="number"
                  min={0}
                  value={form.two_wheels}
                  onChange={(e) =>
                    updateField("two_wheels", Number(e.target.value) || 0)
                  }
                  disabled={busy}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="res-4w">4 Wheels</Label>
                <Input
                  id="res-4w"
                  type="number"
                  min={0}
                  value={form.four_wheels}
                  onChange={(e) =>
                    updateField("four_wheels", Number(e.target.value) || 0)
                  }
                  disabled={busy}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="res-8w">8 Wheels</Label>
                <Input
                  id="res-8w"
                  type="number"
                  min={0}
                  value={form.eight_wheels}
                  onChange={(e) =>
                    updateField("eight_wheels", Number(e.target.value) || 0)
                  }
                  disabled={busy}
                />
              </div>
            </div>
          </div>

          {duplicateMatches.length > 0 && (
            <div
              className={`rounded-xl border p-3.5 text-xs ${
                hasExactDuplicate
                  ? "border-destructive/60 bg-destructive/10 text-destructive"
                  : "border-amber-400/70 bg-amber-50/70 text-amber-950 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-100"
              }`}
            >
              <div className="flex items-center gap-2 font-semibold">
                <Sparkles className="size-4 shrink-0" />
                <span>
                  {hasExactDuplicate
                    ? "AI Duplicate Guard — Exact Duplicate Blocked"
                    : "AI Duplicate Detection — Similar Household Found"}
                </span>
              </div>
              <ul className="mt-2 space-y-1.5">
                {duplicateMatches.map((m) => (
                  <li
                    key={m.id}
                    className="rounded-md border border-current/15 bg-background/70 px-2.5 py-1.5 text-foreground"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold">
                        {m.name}{" "}
                        <span className="font-mono text-[11px] text-muted-foreground">
                          ({m.registration_no})
                        </span>
                      </span>
                      <Badge
                        variant={
                          m.severity === "exact" ? "destructive" : "secondary"
                        }
                        className="text-[10px]"
                      >
                        {m.confidence}% match
                      </Badge>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      {m.address} · {m.reasons.join("; ")}
                    </p>
                  </li>
                ))}
              </ul>
              {!recordId && hasHighDuplicate && !hasExactDuplicate && (
                <label className="mt-2.5 flex cursor-pointer items-center gap-2 font-medium text-foreground">
                  <input
                    type="checkbox"
                    checked={allowSimilarOverride}
                    onChange={(e) => setAllowSimilarOverride(e.target.checked)}
                    className="size-3.5 rounded border"
                  />
                  <span>
                    I verified this is a distinct household (not a duplicate)
                  </span>
                </label>
              )}
            </div>
          )}

          {error && <p className="text-sm text-destructive">{error}</p>}

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button disabled={busy || (!recordId && hasExactDuplicate)}>
              {busy
                ? "Saving…"
                : recordId
                  ? "Save changes"
                  : "Create household"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function ImportResidenceDialog({
  onClose,
  onImported,
}: {
  onClose: () => void
  onImported: () => void
}) {
  const [rawText, setRawText] = useState("")
  const [preview, setPreview] = useState<ResidenceFormValues[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  function handleParse(text: string) {
    setRawText(text)
    setError("")
    try {
      const rows = parseImportedResidenceText(text)
      setPreview(rows)
    } catch {
      setPreview([])
      setError("Could not parse the file. Use valid CSV or JSON format.")
    }
  }

  function downloadTemplate() {
    const csv = [
      "DHSUD-NCR Registration No.,First Name,Middle Name,Last Name,Suffix Name,Name,Contact,Email,Subdivision,Barangay,Street,House Number,Blk,Lot,No. of Residents,Ownership,2 Wheels,4 Wheels,8 Wheels",
      "DHSUD-NCR-2026-0001,Juan,Santos,Dela Cruz,,Juan Santos Dela Cruz,09171234567,juan@example.com,Hillcrest,Barangay 173 NCR-Caloocan City,Narra St.,12,5,10,4,Owner,1,1,0",
    ].join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = "residence-import-template.csv"
    link.click()
    URL.revokeObjectURL(url)
  }

  async function saveImport() {
    if (!preview.length || busy) return
    setBusy(true)
    setError("")
    try {
      await requestJson(
        "/api/residences",
        {
          method: "POST",
          body: JSON.stringify({ items: preview }),
        },
        "Unable to import residences."
      )
      onImported()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to import residences."
      )
      setBusy(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent
        showCloseButton={!busy}
        className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl"
      >
        <DialogHeader>
          <DialogTitle>Import residence data</DialogTitle>
          <DialogDescription>
            Upload a CSV or JSON file (or paste spreadsheet rows) to save
            residence records keyed by DHSUD-NCR Registration No.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Input
              type="file"
              accept=".csv,.txt,.json"
              disabled={busy}
              className="max-w-xs"
              onChange={async (e) => {
                const file = e.target.files?.[0]
                if (!file) return
                const text = await file.text()
                handleParse(text)
              }}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={downloadTemplate}
            >
              <Download /> Download CSV template
            </Button>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="import-paste">
              Or paste CSV / JSON residence records
            </Label>
            <textarea
              id="import-paste"
              value={rawText}
              onChange={(e) => handleParse(e.target.value)}
              placeholder="DHSUD-NCR Registration No.,First Name,Middle Name,Last Name,Suffix Name,Name,Contact,Email,Subdivision,Barangay,No. of Residents,Ownership,2 Wheels,4 Wheels,8 Wheels"
              className="min-h-32 w-full rounded-md border bg-background p-3 font-mono text-xs"
              disabled={busy}
            />
          </div>

          {preview.length > 0 && (
            <div className="grid gap-2">
              <p className="text-xs font-medium text-muted-foreground">
                Ready to save {preview.length} residence record(s):
              </p>
              <div className="max-h-52 overflow-auto rounded-lg border">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b bg-muted/40 text-left">
                      <th className="p-2">DHSUD-NCR Registration No.</th>
                      <th className="p-2">Name</th>
                      <th className="p-2">Email</th>
                      <th className="p-2">Ownership</th>
                      <th className="p-2">Vehicles (2W/4W/8W)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.slice(0, 20).map((item, index) => (
                      <tr key={index} className="border-b last:border-b-0">
                        <td className="p-2 font-medium">
                          {item.registration_no}
                        </td>
                        <td className="p-2">{item.name}</td>
                        <td className="p-2">{item.email || "—"}</td>
                        <td className="p-2">{item.ownership}</td>
                        <td className="p-2">
                          {item.two_wheels} / {item.four_wheels} /{" "}
                          {item.eight_wheels}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {error && <p className="text-sm text-destructive">{error}</p>}

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={busy || preview.length === 0}
              onClick={saveImport}
            >
              {busy ? "Importing…" : `Save imported data (${preview.length})`}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function ResidenceRowActions({
  residence,
  allResidences = [],
  currentRole,
  permissions,
  onRefresh,
}: {
  residence: ResidenceRecord
  allResidences?: ResidenceRecord[]
  currentRole: AccessRole
  permissions: PageActionPermissions
  onRefresh: () => void
}) {
  const [view, setView] = useState(false)
  const [paymentDialog, setPaymentDialog] = useState(false)
  const [edit, setEdit] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [busy, setBusy] = useState(false)

  const canView = permissions.canView
  const canEdit = permissions.canEdit
  const canDelete = permissions.canDelete
  const canCreatePayment = permissions.canAdd || permissions.canEdit

  if (!canView && !canEdit && !canDelete && !canCreatePayment) {
    return <span className="text-xs text-muted-foreground">—</span>
  }

  async function toggleStatus() {
    setBusy(true)
    try {
      await requestJson(
        "/api/residences",
        {
          method: "PATCH",
          body: JSON.stringify({
            id: residence.id,
            active: !residence.active,
          }),
        },
        "Unable to update residence status."
      )
      onRefresh()
    } finally {
      setBusy(false)
    }
  }

  async function deleteResidence() {
    setBusy(true)
    try {
      await requestJson(
        "/api/residences",
        {
          method: "DELETE",
          body: JSON.stringify({ id: residence.id }),
        },
        "Unable to delete residence."
      )
      setConfirmDelete(false)
      onRefresh()
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Actions for ${residence.registration_no}`}
          >
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-full">
          <DropdownMenuGroup>
            <DropdownMenuLabel className="text-muted-foreground">
              Menu
            </DropdownMenuLabel>
            {canView && (
              <DropdownMenuItem onClick={() => setView(true)}>
                <Eye /> View details &amp; payments
              </DropdownMenuItem>
            )}
            {canEdit && (
              <DropdownMenuItem onClick={() => setEdit(true)}>
                <Pencil /> Edit details
              </DropdownMenuItem>
            )}
          </DropdownMenuGroup>
          {(canEdit || canDelete) && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuLabel className="text-muted-foreground">
                  Danger zone
                </DropdownMenuLabel>
                {canEdit && (
                  <DropdownMenuItem disabled={busy} onClick={toggleStatus}>
                    <Power />{" "}
                    {residence.active ? "Set inactive" : "Set active"}
                  </DropdownMenuItem>
                )}
                {canDelete && (
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => setConfirmDelete(true)}
                  >
                    <Trash2 /> Delete residence
                  </DropdownMenuItem>
                )}
              </DropdownMenuGroup>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {view && (
        <RecordSheet
          title="Residence details"
          description="Complete DHSUD-NCR residence registration, payment records, map location, and logs."
          onClose={() => setView(false)}
        >
          <ResidenceDetailsView
            residence={residence}
            currentRole={currentRole}
            permissions={permissions}
            onRefresh={onRefresh}
          />
        </RecordSheet>
      )}

      {paymentDialog && (
        <PaymentRecordDialog
          residence={residence}
          currentRole={currentRole}
          canCreatePayment={canCreatePayment}
          onClose={() => setPaymentDialog(false)}
          onRefresh={onRefresh}
        />
      )}

      {edit && (
        <ResidenceFormDialog
          title="Edit Household Record"
          description="Update standardized household details with live AI duplicate detection."
          recordId={residence.id}
          existingResidences={allResidences}
          initial={{
            registration_no: residence.registration_no,
            name: residence.name,
            contact: residence.contact,
            email: residence.email,
            subdivision: residence.subdivision,
            barangay: residence.barangay,
            street: residence.street,
            house_number: residence.house_number,
            blk: residence.blk,
            lot: residence.lot,
            first_name: residence.first_name,
            middle_name: residence.middle_name,
            last_name: residence.last_name,
            suffix_name: residence.suffix_name,
            no_of_residents: residence.no_of_residents,
            ownership: residence.ownership,
            property_type: residence.property_type ?? "Residential",
            sticker_number: residence.sticker_number ?? "",
            sticker_issued_at: residence.sticker_issued_at ?? "",
            dues_exempt: residence.dues_exempt === true,
            dues_exempt_reason: residence.dues_exempt_reason ?? "",
            two_wheels: residence.two_wheels,
            four_wheels: residence.four_wheels,
            eight_wheels: residence.eight_wheels,
          }}
          onClose={() => setEdit(false)}
          onSaved={() => {
            setEdit(false)
            onRefresh()
          }}
        />
      )}

      {confirmDelete && (
        <Dialog
          open
          onOpenChange={(open) => !open && !busy && setConfirmDelete(false)}
        >
          <DialogContent showCloseButton={!busy} className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Delete residence</DialogTitle>
              <DialogDescription>
                Are you sure you want to permanently delete residence{" "}
                <span className="font-medium text-foreground">
                  {residence.registration_no}
                </span>{" "}
                ({residence.name})?
              </DialogDescription>
            </DialogHeader>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={busy}
                onClick={deleteResidence}
              >
                {busy ? "Deleting…" : "Delete residence"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}

export function ResidenceClient({
  residences: initialResidences,
  currentRole,
  permissions,
}: {
  residences: ResidenceRecord[]
  currentRole: AccessRole
  permissions: PageActionPermissions
}) {
  const router = useRouter()
  const [residences, setResidences] = useState(initialResidences)
  const [createOpen, setCreateOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [qualityOpen, setQualityOpen] = useState(false)
  const [selectedResidenceId, setSelectedResidenceId] = useState<string | null>(
    null
  )
  const selectedResidence =
    residences.find((item) => item.id === selectedResidenceId) ?? null

  const qualityReport = useMemo(
    () => scanHouseholdDataQuality(residences),
    [residences]
  )

  useEffect(() => {
    setResidences(initialResidences)
  }, [initialResidences])

  function refreshList() {
    router.refresh()
  }

  const columns: ColumnDef<ResidenceRecord>[] = [
    {
      accessorKey: "registration_no",
      header: "DHSUD-NCR Registration No.",
      cell: ({ row }) => (
        <span className="font-mono text-xs font-medium text-primary">
          {row.original.registration_no}
        </span>
      ),
    },
    {
      accessorKey: "name",
      header: "Name",
      cell: ({ row }) => (
        <span className="text-sm">{row.original.name}</span>
      ),
    },
    {
      accessorKey: "email",
      header: "Email",
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          {row.original.email || "—"}
        </span>
      ),
    },
    {
      id: "address",
      header: "Address (Blk / Lot / Street)",
      accessorFn: (r) =>
        [
          r.house_number ? `#${r.house_number}` : "",
          r.blk ? `Blk ${r.blk}` : "",
          r.lot ? `Lot ${r.lot}` : "",
          r.street,
        ]
          .filter(Boolean)
          .join(", "),
      cell: ({ row }) => {
        const parts = [
          row.original.house_number ? `#${row.original.house_number}` : "",
          row.original.blk ? `Blk ${row.original.blk}` : "",
          row.original.lot ? `Lot ${row.original.lot}` : "",
          row.original.street,
        ].filter(Boolean)
        return (
          <span className="text-xs text-muted-foreground">
            {parts.length ? parts.join(", ") : "—"}
          </span>
        )
      },
    },
    {
      accessorKey: "ownership",
      header: "Ownership",
      cell: ({ row }) => (
        <Badge variant="secondary">{row.original.ownership}</Badge>
      ),
    },
    {
      id: "vehicles",
      header: "Residents Vehicle",
      accessorFn: (r) =>
        `2W: ${r.two_wheels}, 4W: ${r.four_wheels}, 8W: ${r.eight_wheels}`,
      cell: ({ row }) => (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <Badge variant="secondary">2W: {row.original.two_wheels}</Badge>
          <Badge variant="secondary">4W: {row.original.four_wheels}</Badge>
          <Badge variant="secondary">8W: {row.original.eight_wheels}</Badge>
        </div>
      ),
    },
    {
      accessorKey: "added_by",
      header: "Added by",
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          {row.original.added_by || "System"}
        </span>
      ),
    },
    {
      id: "standing",
      header: "Standing",
      accessorFn: (r) => evaluateHouseholdStanding(r).standing,
      cell: ({ row }) => {
        const st = evaluateHouseholdStanding(row.original)
        return <Badge variant={st.badgeVariant}>{st.standing}</Badge>
      },
    },
    {
      id: "status",
      header: "Status",
      accessorFn: (r) => (r.active ? "Active" : "Inactive"),
      cell: ({ row }) => (
        <Badge variant={row.original.active ? "default" : "secondary"}>
          {row.original.active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => (
        <ResidenceRowActions
          residence={row.original}
          allResidences={residences}
          currentRole={currentRole}
          permissions={permissions}
          onRefresh={refreshList}
        />
      ),
    },
  ]

  return (
    <>
      {/* DATA QUALITY & AI DUPLICATE GUARD SUMMARY BAR */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border bg-card p-3.5 shadow-xs">
          <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            Registered Households
          </p>
          <p className="mt-1 text-2xl font-bold">{qualityReport.totalRecords}</p>
          <p className="text-xs text-muted-foreground">
            Standardized 22-street masterlist
          </p>
        </div>

        <div className="rounded-xl border bg-card p-3.5 shadow-xs">
          <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            Data Quality Score
          </p>
          <p className="mt-1 text-2xl font-bold text-primary">
            {qualityReport.qualityScore}%
          </p>
          <p className="text-xs text-muted-foreground">
            {qualityReport.cleanRecords} of {qualityReport.totalRecords} records
            complete &amp; clean
          </p>
        </div>

        <div className="rounded-xl border bg-card p-3.5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              AI Duplicate Alerts
            </p>
            <Sparkles className="size-3.5 text-primary" />
          </div>
          <p
            className={`mt-1 text-2xl font-bold ${
              qualityReport.duplicatePairs.length > 0
                ? "text-destructive"
                : "text-primary"
            }`}
          >
            {qualityReport.duplicatePairs.length}
          </p>
          <p className="text-xs text-muted-foreground">
            Suspected duplicate household pairs
          </p>
        </div>

        <div className="rounded-xl border bg-card p-3.5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              Incomplete / Inconsistent
            </p>
            <AlertTriangle className="size-3.5 text-amber-600" />
          </div>
          <p
            className={`mt-1 text-2xl font-bold ${
              qualityReport.incompleteRecords.length > 0
                ? "text-amber-600"
                : "text-primary"
            }`}
          >
            {qualityReport.incompleteRecords.length}
          </p>
          <p className="text-xs text-muted-foreground">
            Missing Blk/Lot, House #, or Street
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setQualityOpen(true)}
          className="gap-1.5"
        >
          <Sparkles className="size-4 text-primary" />
          AI Data Scan
          {qualityReport.duplicatePairs.length +
            qualityReport.incompleteRecords.length >
            0 && (
            <Badge variant="destructive" className="ml-1 text-[10px]">
              {qualityReport.duplicatePairs.length +
                qualityReport.incompleteRecords.length}
            </Badge>
          )}
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          {(permissions.canAdd || currentRole <= 2) && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1.5">
                  More Tools
                  <ChevronDown className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuLabel className="text-xs text-muted-foreground">
                  Household Tools
                </DropdownMenuLabel>
                <DropdownMenuGroup>
                  {permissions.canAdd && (
                    <DropdownMenuItem onClick={() => setImportOpen(true)}>
                      <FileUp className="size-4" />
                      Import CSV / JSON
                    </DropdownMenuItem>
                  )}
                  {currentRole <= 2 && (
                    <DropdownMenuItem asChild>
                      <Link href="/archive-residence">
                        <Archive className="size-4" />
                        Archived Households
                      </Link>
                    </DropdownMenuItem>
                  )}
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          {permissions.canAdd && (
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <CirclePlus className="size-4" /> Add Household
            </Button>
          )}
        </div>
      </div>

      <DataTable
        label="households"
        data={residences}
        columns={columns}
        onRowClick={
          permissions.canView
            ? (row) => setSelectedResidenceId(row.id)
            : undefined
        }
      />

      {qualityOpen && (
        <Dialog open onOpenChange={(open) => !open && setQualityOpen(false)}>
          <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-3xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Sparkles className="size-5 text-primary" />
                AI Duplicate Detection &amp; Record Validation Report
              </DialogTitle>
              <DialogDescription>
                Automatically detects duplicate names/addresses (fuzzy
                matching) and incomplete or inconsistent household fields.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-5">
              <section className="space-y-2">
                <h4 className="flex items-center gap-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  <ShieldAlert className="size-4 text-destructive" />
                  Detected Potential Duplicates (
                  {qualityReport.duplicatePairs.length})
                </h4>
                {qualityReport.duplicatePairs.length === 0 ? (
                  <div className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
                    No duplicate households detected across all{" "}
                    {qualityReport.totalRecords} active records.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {qualityReport.duplicatePairs.map((pair, idx) => (
                      <div
                        key={`${pair.a.id}-${pair.b.id}-${idx}`}
                        className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Badge
                            variant={
                              pair.severity === "exact"
                                ? "destructive"
                                : "secondary"
                            }
                          >
                            {pair.confidence}% similarity ·{" "}
                            {pair.severity.toUpperCase()}
                          </Badge>
                          <span className="text-[11px] text-muted-foreground">
                            {pair.reasons.join(" · ")}
                          </span>
                        </div>
                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                          <button
                            type="button"
                            onClick={() => {
                              setQualityOpen(false)
                              setSelectedResidenceId(pair.a.id)
                            }}
                            className="rounded-md border bg-background p-2 text-left hover:border-primary"
                          >
                            <p className="font-semibold">{pair.a.name}</p>
                            <p className="font-mono text-[11px] text-primary">
                              {pair.a.registration_no}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {pair.a.address}
                            </p>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setQualityOpen(false)
                              setSelectedResidenceId(pair.b.id)
                            }}
                            className="rounded-md border bg-background p-2 text-left hover:border-primary"
                          >
                            <p className="font-semibold">{pair.b.name}</p>
                            <p className="font-mono text-[11px] text-primary">
                              {pair.b.registration_no}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {pair.b.address}
                            </p>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="space-y-2">
                <h4 className="flex items-center gap-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  <AlertTriangle className="size-4 text-amber-600" />
                  Incomplete or Inconsistent Records (
                  {qualityReport.incompleteRecords.length})
                </h4>
                {qualityReport.incompleteRecords.length === 0 ? (
                  <div className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
                    All {qualityReport.totalRecords} active households pass
                    required field validation.
                  </div>
                ) : (
                  <div className="max-h-60 space-y-1.5 overflow-y-auto pr-1">
                    {qualityReport.incompleteRecords.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/20 px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="font-semibold">{item.name}</span>{" "}
                          <span className="font-mono text-[11px] text-muted-foreground">
                            ({item.registration_no})
                          </span>
                          <p className="text-[11px] text-amber-700 dark:text-amber-300">
                            {item.issues.join(" · ")}
                          </p>
                        </div>
                        <Button
                          size="xs"
                          variant="outline"
                          onClick={() => {
                            setQualityOpen(false)
                            setSelectedResidenceId(item.id)
                          }}
                        >
                          Inspect
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {selectedResidence && permissions.canView && (
        <RecordSheet
          title="Household details"
          description="Standardized household profile, dues & payments, location map, and change history."
          onClose={() => setSelectedResidenceId(null)}
        >
          <ResidenceDetailsView
            residence={selectedResidence}
            currentRole={currentRole}
            permissions={permissions}
            onRefresh={refreshList}
          />
        </RecordSheet>
      )}

      {createOpen && (
        <ResidenceFormDialog
          title="Add Household Record"
          description="Register a validated household record with standardized address and real-time AI duplicate detection."
          initial={EMPTY_FORM}
          existingResidences={residences}
          onClose={() => setCreateOpen(false)}
          onSaved={() => {
            setCreateOpen(false)
            refreshList()
          }}
        />
      )}

      {importOpen && (
        <ImportResidenceDialog
          onClose={() => setImportOpen(false)}
          onImported={() => {
            setImportOpen(false)
            refreshList()
          }}
        />
      )}
    </>
  )
}
