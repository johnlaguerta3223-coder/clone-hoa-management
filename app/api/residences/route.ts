import { randomUUID } from "node:crypto"
import { z } from "zod"
import { canAccessFromDatabase } from "@/lib/access-permissions-data"
import { findDuplicateMatches } from "@/lib/duplicate-detection"
import { getAdminDatabase } from "@/lib/firebase-admin"
import { HOA_MONTHLY_DUES_RATE, OFFICIAL_STREETS } from "@/lib/hoa-masterlist"
import { sendPaymentConfirmationEmail } from "@/lib/mail"
import { getCurrentSession, type AppSession } from "@/lib/session"
import { loadResidences, normalizeRegistrationKey } from "@/lib/workspace-data"
import type { OwnershipType, PaymentStatus } from "@/lib/workspace"

export const runtime = "nodejs"

const ownershipEnum = z.enum(["Owner", "Non-Occupant", "Tenant"])
const propertyTypeEnum = z.enum([
  "Residential",
  "Apartment",
  "Commercial",
  "Church",
])
const paymentChannelEnum = z.enum([
  "Collector Terminal (Cash)",
  "Office Walk-in (Cash)",
  "Bank Deposit (Verification)",
  "Online Payment (GCash / QR Ph)",
])
const payerTypeEnum = z.enum(["Owner", "Tenant", "Representative"])

const residenceBaseSchema = z.object({
  registration_no: z
    .string()
    .trim()
    .min(1, "DHSUD-NCR Registration No. is required.")
    .max(120),
  name: z.string().trim().max(180).optional().default(""),
  contact: z.string().trim().max(60).optional().default(""),
  email: z
    .union([
      z.literal(""),
      z.string().trim().email("Enter a valid email address."),
    ])
    .optional()
    .default(""),
  subdivision: z.string().trim().max(120).optional().default("Hillcrest"),
  barangay: z
    .string()
    .trim()
    .max(180)
    .optional()
    .default("Brgy. Congress 173, North Caloocan"),
  street: z
    .string()
    .trim()
    .min(1, "Official Street is required.")
    .refine(
      (val) => (OFFICIAL_STREETS as readonly string[]).includes(val),
      "Select one of the 22 official UHVHAI streets."
    ),
  house_number: z.string().trim().max(60).optional().default(""),
  blk: z.string().trim().max(60).optional().default(""),
  lot: z.string().trim().max(60).optional().default(""),
  first_name: z.string().trim().min(1, "First Name is required.").max(80),
  middle_name: z.string().trim().max(80).optional().default(""),
  last_name: z.string().trim().min(1, "Last Name is required.").max(80),
  suffix_name: z.string().trim().max(40).optional().default(""),
  no_of_residents: z.coerce.number().int().min(0).max(1000).default(1),
  ownership: ownershipEnum.default("Owner"),
  property_type: propertyTypeEnum.optional().default("Residential"),
  sticker_number: z.string().trim().max(60).optional().default(""),
  sticker_issued_at: z.string().trim().max(40).optional().default(""),
  dues_exempt: z.boolean().optional().default(false),
  dues_exempt_reason: z.string().trim().max(180).optional().default(""),
  two_wheels: z.coerce.number().int().min(0).max(1000).default(0),
  four_wheels: z.coerce.number().int().min(0).max(1000).default(0),
  eight_wheels: z.coerce.number().int().min(0).max(1000).default(0),
  active: z.boolean().optional().default(true),
})

const residenceInputSchema = residenceBaseSchema.superRefine((val, ctx) => {
  const hasBlk = Boolean(val.blk?.trim())
  const hasLot = Boolean(val.lot?.trim())
  const hasHouse = Boolean(val.house_number?.trim())

  if ((hasBlk && !hasLot) || (!hasBlk && hasLot)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Enter both Block and Lot numbers (incomplete Block/Lot pair).",
      path: [hasBlk ? "lot" : "blk"],
    })
  }
  if (!hasHouse && !(hasBlk && hasLot)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Enter either Block & Lot or a House Number to avoid incomplete addresses.",
      path: ["blk"],
    })
  }
})

const paymentStatusEnum = z.enum([
  "Paid",
  "Partially Paid",
  "Pending",
  "Declined",
])

const paymentInputSchema = z.object({
  id: z.string().trim().min(1),
  action: z.literal("add_payment"),
  description: z.string().trim().min(1, "Description is required.").max(180),
  applicable_period: z
    .string()
    .trim()
    .min(1, "Applicable period is required.")
    .max(120),
  period_from: z.string().trim().max(60).optional().default(""),
  period_to: z.string().trim().max(60).optional().default(""),
  payment_channel: paymentChannelEnum
    .optional()
    .default("Office Walk-in (Cash)"),
  paid_by: payerTypeEnum.optional().default("Owner"),
  payer_name: z.string().trim().max(120).optional().default(""),
  amount: z.coerce.number().positive("Amount must be greater than 0."),
  amount_due: z.coerce.number().positive().optional(),
  status: paymentStatusEnum.optional().default("Paid"),
  paid_at: z.string().trim().min(1, "Payment date is required.").max(40),
  notes: z.string().trim().max(300).optional().default(""),
})

const editPaymentSchema = z.object({
  id: z.string().trim().min(1),
  action: z.literal("edit_payment"),
  payment_id: z.string().trim().min(1),
  description: z.string().trim().min(1, "Description is required.").max(180),
  applicable_period: z
    .string()
    .trim()
    .min(1, "Applicable period is required.")
    .max(120),
  period_from: z.string().trim().max(60).optional().default(""),
  period_to: z.string().trim().max(60).optional().default(""),
  payment_channel: paymentChannelEnum
    .optional()
    .default("Office Walk-in (Cash)"),
  paid_by: payerTypeEnum.optional().default("Owner"),
  payer_name: z.string().trim().max(120).optional().default(""),
  amount: z.coerce.number().positive("Amount must be greater than 0."),
  amount_due: z.coerce.number().positive().optional(),
  status: paymentStatusEnum.optional().default("Paid"),
  paid_at: z.string().trim().min(1, "Payment date is required.").max(40),
  notes: z.string().trim().max(300).optional().default(""),
})

const approvePaymentSchema = z.object({
  id: z.string().trim().min(1),
  action: z.literal("approve_payment"),
  payment_id: z.string().trim().min(1),
  status: z.enum(["Paid", "Partially Paid"]).optional(),
})

const declinePaymentSchema = z.object({
  id: z.string().trim().min(1),
  action: z.literal("decline_payment"),
  payment_id: z.string().trim().min(1),
  decline_reason: z
    .string()
    .trim()
    .min(3, "Please provide a reason for declining this payment.")
    .max(300),
})

const submitProofSchema = z.object({
  id: z.string().trim().min(1),
  action: z.literal("submit_proof"),
  applicable_period: z
    .string()
    .trim()
    .min(1, "Applicable month/period is required.")
    .max(120),
  period_from: z.string().trim().max(60).optional().default(""),
  period_to: z.string().trim().max(60).optional().default(""),
  amount: z.coerce.number().positive("Amount must be greater than 0."),
  amount_due: z.coerce.number().positive().optional(),
  payment_channel: paymentChannelEnum
    .optional()
    .default("Bank Deposit (Verification)"),
  paid_by: payerTypeEnum.optional().default("Owner"),
  payer_name: z.string().trim().max(120).optional().default(""),
  paid_at: z.string().trim().min(1, "Payment date is required.").max(40),
  proof_reference: z
    .string()
    .trim()
    .min(2, "Enter your payment reference number.")
    .max(120),
  proof_image: z
    .string()
    .trim()
    .min(20, "Upload a proof of payment image/receipt.")
    .max(600_000, "Proof image is too large. Please use a smaller image."),
  notes: z.string().trim().max(300).optional().default(""),
})

const mapUpdateSchema = z.object({
  id: z.string().trim().min(1),
  action: z.literal("update_map"),
  block: z.string().trim().max(40).optional().default(""),
  lot: z.string().trim().max(40).optional().default(""),
  phase: z.string().trim().max(60).optional().default(""),
  latitude: z.string().trim().max(40).optional().default(""),
  longitude: z.string().trim().max(40).optional().default(""),
  notes: z.string().trim().max(300).optional().default(""),
})

function buildLogEntry(
  action: string,
  details: string,
  session: AppSession,
  now: number
) {
  return {
    action,
    details,
    actor_name: session.name || session.email,
    actor_id: session.userId,
    created_at: now,
  }
}

function buildResidencePayload(
  input: z.infer<typeof residenceInputSchema>,
  session: AppSession,
  now: number,
  logAction: string,
  logDetails: string,
  existing?: Record<string, unknown>
) {
  const fullName = [
    input.first_name,
    input.middle_name,
    input.last_name,
    input.suffix_name,
  ]
    .filter(Boolean)
    .join(" ")
  const name = input.name.trim() || fullName
  const ownership: OwnershipType = input.ownership
  const existingLogs =
    existing?.logs && typeof existing.logs === "object"
      ? (existing.logs as Record<string, unknown>)
      : {}
  const logId = `log_${now}_${randomUUID().slice(0, 6)}`

  return {
    ...(existing ?? {}),
    registration_no: input.registration_no.trim(),
    name,
    contact: input.contact.trim(),
    email: input.email.trim().toLowerCase(),
    subdivision: input.subdivision.trim() || "Hillcrest",
    barangay: input.barangay.trim() || "Barangay 173 NCR-Caloocan City",
    street: input.street.trim(),
    house_number: input.house_number.trim(),
    blk: input.blk.trim(),
    lot: input.lot.trim(),
    first_name: input.first_name.trim(),
    middle_name: input.middle_name.trim(),
    last_name: input.last_name.trim(),
    suffix_name: input.suffix_name.trim(),
    no_of_residents: input.no_of_residents,
    ownership,
    property_type: input.property_type,
    sticker_number: input.sticker_number.trim(),
    sticker_issued_at: input.sticker_issued_at.trim(),
    dues_exempt: input.dues_exempt,
    dues_exempt_reason: input.dues_exempt_reason.trim(),
    owner: ownership === "Owner",
    non_occupant: ownership === "Non-Occupant",
    tenant: ownership === "Tenant",
    two_wheels: input.two_wheels,
    four_wheels: input.four_wheels,
    eight_wheels: input.eight_wheels,
    active: input.active,
    is_deleted:
      existing?.is_deleted === 1 || existing?.is_deleted === true ? 1 : 0,
    created_at:
      typeof existing?.created_at === "number" ? existing.created_at : now,
    created_by:
      typeof existing?.created_by === "string"
        ? existing.created_by
        : session.userId,
    added_by:
      typeof existing?.added_by === "string" && existing.added_by
        ? existing.added_by
        : session.name || session.email,
    updated_at: now,
    updated_by: session.userId,
    logs: {
      ...existingLogs,
      [logId]: buildLogEntry(logAction, logDetails, session, now),
    },
  }
}

export async function GET() {
  const session = await getCurrentSession()
  if (
    !session ||
    !(
      (await canAccessFromDatabase(session.role, "residence", "page")) ||
      (await canAccessFromDatabase(session.role, "residence", "view"))
    )
  ) {
    return Response.json(
      { error: "You do not have permission to view residences." },
      { status: 403 }
    )
  }

  const residences = await loadResidences(session.role)
  return Response.json(
    { residences },
    { headers: { "Cache-Control": "no-store" } }
  )
}

export async function POST(request: Request) {
  try {
    const session = await getCurrentSession()
    if (
      !session ||
      !(await canAccessFromDatabase(session.role, "residence", "add"))
    ) {
      return Response.json(
        { error: "You are not allowed to create or import residences." },
        { status: 403 }
      )
    }

    const body = await request.json()
    const db = getAdminDatabase()
    const now = Date.now()
    const existingSnap = await db.ref("residences").get()
    const existingAll = (existingSnap.val() ?? {}) as Record<
      string,
      Record<string, unknown>
    >

    if (body && typeof body === "object" && "items" in body) {
      const { items } = z
        .object({
          items: z
            .array(residenceInputSchema)
            .min(1, "Provide at least one residence record to import.")
            .max(1000),
        })
        .parse(body)

      const updates: Record<string, unknown> = {}
      for (const item of items) {
        const key = normalizeRegistrationKey(item.registration_no)
        if (!key) continue
        updates[`residences/${key}`] = buildResidencePayload(
          item,
          session,
          now,
          existingAll[key] ? "Imported Update" : "Imported Residence",
          `Imported record for DHSUD-NCR Registration No. ${item.registration_no.trim()}.`,
          existingAll[key]
        )
      }

      await db.ref().update(updates)
      return Response.json({
        success: true,
        imported: Object.keys(updates).length,
      })
    }

    const input = residenceInputSchema.parse(body)
    const key = normalizeRegistrationKey(input.registration_no)
    if (!key) {
      return Response.json(
        { error: "Enter a valid DHSUD-NCR Registration No." },
        { status: 400 }
      )
    }

    const duplicate = Object.entries(existingAll).some(
      ([id, rec]) =>
        rec?.is_deleted !== 1 &&
        rec?.is_deleted !== true &&
        (id === key ||
          String(rec?.registration_no ?? "")
            .trim()
            .toLowerCase() === input.registration_no.trim().toLowerCase())
    )
    if (duplicate) {
      return Response.json(
        {
          error:
            "A household with that DHSUD-NCR Registration No. already exists.",
        },
        { status: 409 }
      )
    }

    const activeExisting = Object.entries(existingAll)
      .filter(([, rec]) => rec && rec.is_deleted !== 1 && rec.is_deleted !== true)
      .map(([existingId, rec]) => ({
        id: existingId,
        registration_no: String(rec.registration_no ?? existingId),
        first_name: String(rec.first_name ?? ""),
        middle_name: String(rec.middle_name ?? ""),
        last_name: String(rec.last_name ?? ""),
        name: String(rec.name ?? ""),
        street: String(rec.street ?? ""),
        blk: String(rec.blk ?? ""),
        lot: String(rec.lot ?? ""),
        house_number: String(rec.house_number ?? ""),
      }))

    const aiMatches = findDuplicateMatches(input, activeExisting)
    const exactMatch = aiMatches.find((m) => m.severity === "exact")
    if (exactMatch) {
      return Response.json(
        {
          error: `Duplicate household detected (${exactMatch.confidence}% match with ${exactMatch.name} at ${exactMatch.address}): ${exactMatch.reasons.join("; ")}.`,
          matches: aiMatches,
        },
        { status: 409 }
      )
    }
    const allowSimilar = Boolean(
      body && typeof body === "object" && (body as Record<string, unknown>).allow_similar_override === true
    )
    const highMatch = aiMatches.find((m) => m.severity === "high")
    if (highMatch && !allowSimilar) {
      return Response.json(
        {
          error: `Potential duplicate household detected (${highMatch.confidence}% match with ${highMatch.name} at ${highMatch.address}): ${highMatch.reasons.join("; ")}. Confirm override if this is a distinct household.`,
          needs_confirmation: true,
          matches: aiMatches,
        },
        { status: 409 }
      )
    }

    await db
      .ref(`residences/${key}`)
      .set(
        buildResidencePayload(
          input,
          session,
          now,
          "Created Residence",
          `Created residence record ${input.registration_no.trim()}.`
        )
      )

    return Response.json({ success: true, id: key })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: error.issues[0]?.message || "Check the residence fields." },
        { status: 400 }
      )
    }
    console.error("Create/import residence failed", error)
    return Response.json(
      { error: "Unable to save residence data." },
      { status: 500 }
    )
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getCurrentSession()
    if (!session) {
      return Response.json(
        { error: "You are not allowed to update residences." },
        { status: 403 }
      )
    }

    const body = (await request.json()) as Record<string, unknown>
    const isAddPayment = body.action === "add_payment"
    const isEditPayment = body.action === "edit_payment"
    const isApprovePayment = body.action === "approve_payment"
    const isDeclinePayment = body.action === "decline_payment"
    const isSubmitProof = body.action === "submit_proof"
    const isRestore = body.action === "restore"
    const allowed = isSubmitProof
      ? session.role === 5 ||
        (await canAccessFromDatabase(session.role, "paymentRecord", "add"))
      : isAddPayment
        ? (await canAccessFromDatabase(session.role, "residence", "add")) ||
          (await canAccessFromDatabase(session.role, "residence", "edit")) ||
          (await canAccessFromDatabase(session.role, "paymentRecord", "add")) ||
          (await canAccessFromDatabase(session.role, "paymentRecord", "edit"))
        : isEditPayment || isApprovePayment || isDeclinePayment
          ? (await canAccessFromDatabase(session.role, "residence", "edit")) ||
            (await canAccessFromDatabase(session.role, "paymentRecord", "edit"))
          : isRestore
            ? (await canAccessFromDatabase(
                session.role,
                "archiveResidence",
                "edit"
              )) ||
              (await canAccessFromDatabase(session.role, "residence", "edit"))
            : await canAccessFromDatabase(session.role, "residence", "edit")

    if (!allowed) {
      return Response.json(
        { error: "You are not allowed to perform this action on residences." },
        { status: 403 }
      )
    }

    const id = String(body.id ?? "").trim()
    if (!id) {
      return Response.json(
        { error: "Residence ID is required." },
        { status: 400 }
      )
    }

    const db = getAdminDatabase()
    const existingSnap = await db.ref("residences").get()
    const existingAll = (existingSnap.val() ?? {}) as Record<
      string,
      Record<string, unknown>
    >
    const current = existingAll[id]
    if (!current) {
      return Response.json({ error: "Residence not found." }, { status: 404 })
    }

    const now = Date.now()
    const logId = `log_${now}_${randomUUID().slice(0, 6)}`

    // Restore Archived Residence (is_deleted = 0)
    if (body.action === "restore") {
      await db.ref(`residences/${id}`).update({
        is_deleted: 0,
        deleted_at: null,
        deleted_by: null,
        [`logs/${logId}`]: buildLogEntry(
          "Restored Residence",
          "Restored residence from archive (is_deleted = 0).",
          session,
          now
        ),
        updated_at: now,
        updated_by: session.userId,
      })
      return Response.json({ success: true })
    }

    // Homeowner Proof-of-Payment Upload (Role 5 own household, or Officers)
    if (body.action === "submit_proof") {
      if (session.role === 5) {
        const ownsRecord =
          current.account_id === session.userId ||
          (typeof current.email === "string" &&
            session.email &&
            current.email.toLowerCase() === session.email.toLowerCase()) ||
          String(current.name ?? "").trim().toLowerCase() ===
            session.name.trim().toLowerCase()
        if (!ownsRecord) {
          return Response.json(
            {
              error:
                "You can only upload proof of payment for your own household.",
            },
            { status: 403 }
          )
        }
      }

      const proof = submitProofSchema.parse(body)
      const dateStamp = new Date(now)
        .toISOString()
        .slice(0, 10)
        .replaceAll("-", "")
      const autoRef = `PAY-${dateStamp}-${randomUUID().slice(0, 6).toUpperCase()}`
      const paymentId = `pay_${now}_${randomUUID().slice(0, 6)}`
      const actorName = session.name || session.email
      const expectedDue = proof.amount_due ?? HOA_MONTHLY_DUES_RATE

      const initialData = {
        reference_no: autoRef,
        description: "Monthly HOA Dues (Online Proof Submission)",
        applicable_period: proof.applicable_period,
        amount: proof.amount,
        paid_at: proof.paid_at,
        status: "Pending" as PaymentStatus,
        notes: proof.notes || `Proof Ref: ${proof.proof_reference}`,
      }

      await db.ref(`residences/${id}`).update({
        [`payments/${paymentId}`]: {
          ...initialData,
          amount_due: expectedDue,
          period_from: proof.period_from || proof.applicable_period,
          period_to: proof.period_to || proof.applicable_period,
          payment_channel: proof.payment_channel,
          paid_by: proof.paid_by,
          payer_name: proof.payer_name || actorName,
          source: "homeowner_portal",
          proof_reference: proof.proof_reference,
          proof_image: proof.proof_image,
          added_by: actorName,
          created_at: now,
          logs: {
            [logId]: {
              action: "Proof Uploaded",
              actor_name: actorName,
              actor_id: session.userId,
              created_at: now,
              summary: `Uploaded proof of payment (${proof.proof_reference}) for ${proof.applicable_period} — awaiting Treasurer validation`,
              data: initialData,
            },
          },
        },
        [`logs/${logId}`]: buildLogEntry(
          "Proof Uploaded",
          `Homeowner uploaded payment proof ${autoRef} (Ref: ${proof.proof_reference}) for ${proof.applicable_period} - PHP ${proof.amount.toLocaleString("en-PH", { minimumFractionDigits: 2 })} [Pending Verification].`,
          session,
          now
        ),
        updated_at: now,
        updated_by: session.userId,
      })

      return Response.json({ success: true, reference_no: autoRef })
    }

    // Add Payment Record
    if (body.action === "add_payment") {
      const payment = paymentInputSchema.parse(body)
      const dateStamp = new Date(now)
        .toISOString()
        .slice(0, 10)
        .replaceAll("-", "")
      const autoRef = `OR-${dateStamp}-${randomUUID().slice(0, 6).toUpperCase()}`
      const autoReceipt = `ER-${dateStamp}-${randomUUID().slice(0, 6).toUpperCase()}`

      const effectiveStatus: PaymentStatus =
        session.role <= 3
          ? payment.status === "Partially Paid" ||
            (payment.amount_due && payment.amount < payment.amount_due)
            ? "Partially Paid"
            : payment.status === "Pending" && session.role === 1
              ? "Pending"
              : "Paid"
          : "Pending"

      const collectorNote = "For verification by Treasurer/Admin"
      const effectiveNotes =
        session.role === 4
          ? payment.notes
            ? `${payment.notes} (${collectorNote})`
            : collectorNote
          : payment.notes

      const paymentId = `pay_${now}_${randomUUID().slice(0, 6)}`
      const actorName = session.name || session.email
      const initialData = {
        reference_no: autoRef,
        description: payment.description,
        applicable_period: payment.applicable_period,
        amount: payment.amount,
        paid_at: payment.paid_at,
        status: effectiveStatus,
        notes: effectiveNotes,
      }
      await db.ref(`residences/${id}`).update({
        [`payments/${paymentId}`]: {
          ...initialData,
          ...(effectiveStatus === "Paid" || effectiveStatus === "Partially Paid"
            ? {
                receipt_no: autoReceipt,
                approved_by: actorName,
                approved_at: now,
              }
            : {}),
          amount_due: payment.amount_due ?? HOA_MONTHLY_DUES_RATE,
          period_from: payment.period_from,
          period_to: payment.period_to,
          payment_channel: payment.payment_channel,
          paid_by: payment.paid_by,
          payer_name: payment.payer_name,
          added_by: actorName,
          created_at: now,
          logs: {
            [logId]: {
              action: "Created",
              actor_name: actorName,
              actor_id: session.userId,
              created_at: now,
              summary: `Created payment ${autoRef} (${payment.applicable_period}) [${effectiveStatus}]`,
              data: initialData,
            },
          },
        },
        [`logs/${logId}`]: buildLogEntry(
          "Payment Recorded",
          `Added payment ${autoRef} (${payment.description} · ${payment.applicable_period}) - PHP ${payment.amount.toLocaleString("en-PH", { minimumFractionDigits: 2 })} [${effectiveStatus}]${effectiveNotes ? ` — ${effectiveNotes}` : ""}.`,
          session,
          now
        ),
        updated_at: now,
        updated_by: session.userId,
      })
      return Response.json({
        success: true,
        reference_no: autoRef,
        receipt_no:
          effectiveStatus === "Paid" || effectiveStatus === "Partially Paid"
            ? autoReceipt
            : undefined,
      })
    }

    // Edit Existing Payment Record
    if (body.action === "edit_payment") {
      const editInput = editPaymentSchema.parse(body)
      const paymentsMap =
        current.payments && typeof current.payments === "object"
          ? (current.payments as Record<string, Record<string, unknown>>)
          : {}
      const targetPayment = paymentsMap[editInput.payment_id]
      if (!targetPayment) {
        return Response.json(
          { error: "Payment record not found." },
          { status: 404 }
        )
      }

      const refNo = String(
        targetPayment.reference_no ?? editInput.payment_id
      ).trim()
      const previousData = {
        reference_no: refNo,
        description: String(targetPayment.description ?? "").trim(),
        applicable_period: String(targetPayment.applicable_period ?? "").trim(),
        amount: Number(targetPayment.amount ?? 0) || 0,
        paid_at: String(targetPayment.paid_at ?? "").trim(),
        status:
          targetPayment.status === "Pending"
            ? ("Pending" as const)
            : ("Paid" as const),
        notes: String(targetPayment.notes ?? "").trim(),
      }

      const effectiveStatus: PaymentStatus =
        session.role === 4 ? "Pending" : editInput.status
      const newData = {
        reference_no: refNo,
        description: editInput.description,
        applicable_period: editInput.applicable_period,
        amount: editInput.amount,
        paid_at: editInput.paid_at,
        status: effectiveStatus,
        notes: editInput.notes,
      }

      const actorName = session.name || session.email
      await db.ref(`residences/${id}`).update({
        [`payments/${editInput.payment_id}/description`]: newData.description,
        [`payments/${editInput.payment_id}/applicable_period`]:
          newData.applicable_period,
        [`payments/${editInput.payment_id}/period_from`]: editInput.period_from,
        [`payments/${editInput.payment_id}/period_to`]: editInput.period_to,
        [`payments/${editInput.payment_id}/payment_channel`]:
          editInput.payment_channel,
        [`payments/${editInput.payment_id}/paid_by`]: editInput.paid_by,
        [`payments/${editInput.payment_id}/payer_name`]: editInput.payer_name,
        [`payments/${editInput.payment_id}/amount`]: newData.amount,
        [`payments/${editInput.payment_id}/paid_at`]: newData.paid_at,
        [`payments/${editInput.payment_id}/status`]: newData.status,
        [`payments/${editInput.payment_id}/notes`]: newData.notes,
        [`payments/${editInput.payment_id}/updated_by`]: actorName,
        [`payments/${editInput.payment_id}/updated_at`]: now,
        [`payments/${editInput.payment_id}/logs/${logId}`]: {
          action: "Edited",
          actor_name: actorName,
          actor_id: session.userId,
          created_at: now,
          summary: `Edited payment ${refNo} (${newData.applicable_period}) — PHP ${newData.amount.toLocaleString("en-PH", { minimumFractionDigits: 2 })} [${newData.status}]`,
          data: newData,
          previous_data: previousData,
        },
        [`logs/${logId}`]: buildLogEntry(
          "Payment Edited",
          `Edited payment ${refNo} (${newData.description} · ${newData.applicable_period}) - PHP ${newData.amount.toLocaleString("en-PH", { minimumFractionDigits: 2 })} [${newData.status}].`,
          session,
          now
        ),
        updated_at: now,
        updated_by: session.userId,
      })
      return Response.json({ success: true })
    }

    // Approve Pending Payment Record (President or Treasurer only — Separation of Duties)
    if (body.action === "approve_payment") {
      if (session.role !== 1 && session.role !== 3) {
        return Response.json(
          {
            error:
              "Only the HOA President or Treasurer can verify and approve pending payments.",
          },
          { status: 403 }
        )
      }
      const { payment_id, status: requestedStatus } =
        approvePaymentSchema.parse(body)
      const paymentsMap =
        current.payments && typeof current.payments === "object"
          ? (current.payments as Record<string, Record<string, unknown>>)
          : {}
      const targetPayment = paymentsMap[payment_id]
      if (!targetPayment) {
        return Response.json(
          { error: "Payment record not found." },
          { status: 404 }
        )
      }
      const refNo = String(targetPayment.reference_no ?? payment_id).trim()
      const paidAmount = Number(targetPayment.amount ?? 0) || 0
      const dueAmount = Number(targetPayment.amount_due ?? 0) || 0
      const resolvedStatus: "Paid" | "Partially Paid" =
        requestedStatus ??
        (dueAmount > 0 && paidAmount < dueAmount ? "Partially Paid" : "Paid")

      const dateStamp = new Date(now)
        .toISOString()
        .slice(0, 10)
        .replaceAll("-", "")
      const receiptNo =
        String(targetPayment.receipt_no ?? "").trim() ||
        `ER-${dateStamp}-${randomUUID().slice(0, 6).toUpperCase()}`
      const approverLabel = session.name || session.email
      const updatedNotes = `Verified & Approved as ${resolvedStatus} by ${approverLabel} (E-Receipt ${receiptNo})`
      const previousData = {
        reference_no: refNo,
        description: String(targetPayment.description ?? "").trim(),
        applicable_period: String(targetPayment.applicable_period ?? "").trim(),
        amount: paidAmount,
        paid_at: String(targetPayment.paid_at ?? "").trim(),
        status: (targetPayment.status === "Pending"
          ? "Pending"
          : targetPayment.status === "Partially Paid"
            ? "Partially Paid"
            : targetPayment.status === "Declined"
              ? "Declined"
              : "Paid") as PaymentStatus,
        notes: String(targetPayment.notes ?? "").trim(),
      }
      const approvedData = {
        ...previousData,
        status: resolvedStatus,
        notes: updatedNotes,
      }
      await db.ref(`residences/${id}`).update({
        [`payments/${payment_id}/status`]: resolvedStatus,
        [`payments/${payment_id}/receipt_no`]: receiptNo,
        [`payments/${payment_id}/notes`]: updatedNotes,
        [`payments/${payment_id}/declined_reason`]: null,
        [`payments/${payment_id}/declined_by`]: null,
        [`payments/${payment_id}/declined_at`]: null,
        [`payments/${payment_id}/approved_by`]: approverLabel,
        [`payments/${payment_id}/approved_at`]: now,
        [`payments/${payment_id}/updated_by`]: approverLabel,
        [`payments/${payment_id}/updated_at`]: now,
        [`payments/${payment_id}/logs/${logId}`]: {
          action: "Approved",
          actor_name: approverLabel,
          actor_id: session.userId,
          created_at: now,
          summary: `Verified & approved ${refNo} as ${resolvedStatus} (E-Receipt ${receiptNo})`,
          data: approvedData,
          previous_data: previousData,
        },
        [`logs/${logId}`]: buildLogEntry(
          "Payment Approved",
          `Approved payment ${refNo} as ${resolvedStatus} (E-Receipt ${receiptNo}).`,
          session,
          now
        ),
        updated_at: now,
        updated_by: session.userId,
      })

      // Automatic email confirmation with E-Receipt (best-effort; never fails approval if SMTP is unconfigured)
      const recipientEmail = String(current.email ?? "").trim()
      if (recipientEmail) {
        sendPaymentConfirmationEmail({
          email: recipientEmail,
          homeownerName: String(current.name ?? "Homeowner"),
          period: previousData.applicable_period || "Monthly HOA Dues",
          amount: paidAmount,
          status: resolvedStatus,
          receiptNo,
          verifiedBy: approverLabel,
        }).catch((mailErr) => {
          console.warn("Skipped payment confirmation email:", mailErr?.message)
        })
      }

      return Response.json({
        success: true,
        status: resolvedStatus,
        receipt_no: receiptNo,
      })
    }

    // Decline Pending Payment Record (President or Treasurer only — Separation of Duties)
    if (body.action === "decline_payment") {
      if (session.role !== 1 && session.role !== 3) {
        return Response.json(
          {
            error:
              "Only the HOA President or Treasurer can decline payments.",
          },
          { status: 403 }
        )
      }
      const { payment_id, decline_reason } = declinePaymentSchema.parse(body)
      const paymentsMap =
        current.payments && typeof current.payments === "object"
          ? (current.payments as Record<string, Record<string, unknown>>)
          : {}
      const targetPayment = paymentsMap[payment_id]
      if (!targetPayment) {
        return Response.json(
          { error: "Payment record not found." },
          { status: 404 }
        )
      }
      const refNo = String(targetPayment.reference_no ?? payment_id).trim()
      const reviewerLabel = session.name || session.email
      const updatedNotes = `Declined by ${reviewerLabel}: ${decline_reason}`
      const previousData = {
        reference_no: refNo,
        description: String(targetPayment.description ?? "").trim(),
        applicable_period: String(targetPayment.applicable_period ?? "").trim(),
        amount: Number(targetPayment.amount ?? 0) || 0,
        paid_at: String(targetPayment.paid_at ?? "").trim(),
        status: (targetPayment.status === "Pending"
          ? "Pending"
          : "Paid") as PaymentStatus,
        notes: String(targetPayment.notes ?? "").trim(),
      }
      const declinedData = {
        ...previousData,
        status: "Declined" as const,
        notes: updatedNotes,
      }
      await db.ref(`residences/${id}`).update({
        [`payments/${payment_id}/status`]: "Declined",
        [`payments/${payment_id}/declined_reason`]: decline_reason,
        [`payments/${payment_id}/declined_by`]: reviewerLabel,
        [`payments/${payment_id}/declined_at`]: now,
        [`payments/${payment_id}/notes`]: updatedNotes,
        [`payments/${payment_id}/updated_by`]: reviewerLabel,
        [`payments/${payment_id}/updated_at`]: now,
        [`payments/${payment_id}/logs/${logId}`]: {
          action: "Declined",
          actor_name: reviewerLabel,
          actor_id: session.userId,
          created_at: now,
          summary: `Declined payment ${refNo}: ${decline_reason}`,
          data: declinedData,
          previous_data: previousData,
        },
        [`logs/${logId}`]: buildLogEntry(
          "Payment Declined",
          `Declined payment ${refNo}: ${decline_reason}.`,
          session,
          now
        ),
        updated_at: now,
        updated_by: session.userId,
      })
      return Response.json({ success: true, status: "Declined" })
    }

    // Update Map Info
    if (body.action === "update_map") {
      const mapInfo = mapUpdateSchema.parse(body)
      await db.ref(`residences/${id}`).update({
        blk: mapInfo.block,
        lot: mapInfo.lot,
        street: mapInfo.phase,
        map_info: {
          block: mapInfo.block,
          lot: mapInfo.lot,
          phase: mapInfo.phase,
          latitude: mapInfo.latitude,
          longitude: mapInfo.longitude,
          notes: mapInfo.notes,
        },
        [`logs/${logId}`]: buildLogEntry(
          "Map Updated",
          `Updated residence map details (Blk ${mapInfo.block || "—"}, Lot ${mapInfo.lot || "—"}).`,
          session,
          now
        ),
        updated_at: now,
        updated_by: session.userId,
      })
      return Response.json({ success: true })
    }

    // Status-only toggle (Set active / Set inactive)
    if (
      Object.keys(body).length === 2 &&
      "id" in body &&
      typeof body.active === "boolean"
    ) {
      await db.ref(`residences/${id}`).update({
        active: body.active,
        [`logs/${logId}`]: buildLogEntry(
          body.active ? "Activated Residence" : "Deactivated Residence",
          `Residence status changed to ${body.active ? "Active" : "Inactive"}.`,
          session,
          now
        ),
        updated_at: now,
        updated_by: session.userId,
      })
      return Response.json({ success: true })
    }

    const input = residenceInputSchema.parse({
      ...current,
      ...body,
    })
    const nextKey = normalizeRegistrationKey(input.registration_no)
    if (!nextKey) {
      return Response.json(
        { error: "Enter a valid DHSUD-NCR Registration No." },
        { status: 400 }
      )
    }

    const duplicate = Object.entries(existingAll).some(
      ([existingId, rec]) =>
        existingId !== id &&
        (existingId === nextKey ||
          String(rec?.registration_no ?? "")
            .trim()
            .toLowerCase() === input.registration_no.trim().toLowerCase())
    )
    if (duplicate) {
      return Response.json(
        {
          error:
            "Another residence already uses that DHSUD-NCR Registration No.",
        },
        { status: 409 }
      )
    }

    const payload = buildResidencePayload(
      input,
      session,
      now,
      "Updated Residence",
      `Updated residence details for ${input.registration_no.trim()}.`,
      current
    )
    const updates: Record<string, unknown> = {
      [`residences/${nextKey}`]: payload,
    }
    if (nextKey !== id) {
      updates[`residences/${id}`] = null
    }

    await db.ref().update(updates)
    return Response.json({ success: true, id: nextKey })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: error.issues[0]?.message || "Check the residence fields." },
        { status: 400 }
      )
    }
    console.error("Update residence failed", error)
    return Response.json(
      { error: "Unable to update residence." },
      { status: 500 }
    )
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getCurrentSession()
    if (
      !session ||
      !(await canAccessFromDatabase(session.role, "residence", "delete"))
    ) {
      return Response.json(
        { error: "You are not allowed to delete residences." },
        { status: 403 }
      )
    }

    const { id } = z
      .object({ id: z.string().trim().min(1) })
      .parse(await request.json())

    const db = getAdminDatabase()
    const current = (await db.ref(`residences/${id}`).get()).val()
    if (!current) {
      return Response.json({ error: "Residence not found." }, { status: 404 })
    }

    const now = Date.now()
    const logId = `log_${now}_${randomUUID().slice(0, 6)}`
    await db.ref(`residences/${id}`).update({
      is_deleted: 1,
      deleted_at: now,
      deleted_by: session.name || session.email,
      updated_at: now,
      updated_by: session.userId,
      [`logs/${logId}`]: buildLogEntry(
        "Archived Residence",
        "Moved residence to archive (is_deleted = 1).",
        session,
        now
      ),
    })
    return Response.json({ success: true })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: error.issues[0]?.message || "Invalid residence ID." },
        { status: 400 }
      )
    }
    console.error("Delete residence failed", error)
    return Response.json(
      { error: "Unable to delete residence." },
      { status: 500 }
    )
  }
}
