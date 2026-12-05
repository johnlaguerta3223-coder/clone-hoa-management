import { randomUUID } from "node:crypto"
import { z } from "zod"
import {
  currentBillingMonthLabel,
  parseCollectorStatusRecord,
  summarizeResidenceDues,
  type CollectorStatusRecord,
} from "@/lib/collector-status"
import { getAdminDatabase } from "@/lib/firebase-admin"
import {
  BILLING_MONTHS,
  calculatePaymentPromo,
  formatMonthsLabel,
  monthsCoveredByPayment,
  sortMonths,
} from "@/lib/payment-months"
import { authenticateCollectorRequest } from "@/lib/terminal-auth"

export const runtime = "nodejs"

const MONTHLY_DUES_RATE = 150

const terminalPaymentSchema = z.object({
  residence_id: z.string().trim().min(1, "Select a residence."),
  months: z
    .array(z.string().trim())
    .min(1, "Select at least one month.")
    .max(BILLING_MONTHS.length),
  amount: z.coerce.number().positive("Amount must be greater than 0.").optional(),
  amount_received: z.coerce
    .number()
    .nonnegative("Amount received cannot be negative.")
    .optional(),
  notes: z.string().trim().max(300).optional().default(""),
})

export async function POST(request: Request) {
  try {
    const auth = await authenticateCollectorRequest(request, {
      forbiddenMessage: "Only collector accounts can use the payment terminal.",
    })
    if (!auth.ok) {
      return Response.json({ error: auth.error }, { status: auth.status })
    }
    const { session } = auth

    const parsed = terminalPaymentSchema.safeParse(
      await request.json().catch(() => null)
    )
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid payment details." },
        { status: 400 }
      )
    }
    const input = parsed.data

    const invalidMonth = input.months.find((m) => !BILLING_MONTHS.includes(m))
    if (invalidMonth) {
      return Response.json(
        { error: `${invalidMonth} is not a valid billing month.` },
        { status: 400 }
      )
    }
    const months = sortMonths(Array.from(new Set(input.months)))

    const db = getAdminDatabase()
    const residenceRef = db.ref(`residences/${input.residence_id}`)
    const residence = (await residenceRef.get()).val() as Record<
      string,
      unknown
    > | null
    if (
      !residence ||
      residence.is_deleted === 1 ||
      residence.is_deleted === true
    ) {
      return Response.json({ error: "Residence not found." }, { status: 404 })
    }

    // Block months that already have a payment on record.
    const payments = (residence.payments ?? {}) as Record<
      string,
      Record<string, unknown>
    >
    const alreadyCovered = new Set(
      Object.values(payments).flatMap((p) =>
        p && typeof p === "object"
          ? monthsCoveredByPayment({
              applicable_period: String(p.applicable_period ?? ""),
              period_from:
                typeof p.period_from === "string" ? p.period_from : undefined,
              period_to: typeof p.period_to === "string" ? p.period_to : undefined,
              months: Array.isArray(p.months)
                ? (p.months as unknown[]).filter(
                    (m): m is string => typeof m === "string"
                  )
                : undefined,
            })
          : []
      )
    )
    const conflicts = months.filter((m) => alreadyCovered.has(m))
    if (conflicts.length) {
      return Response.json(
        {
          error: `Already paid: ${conflicts.join(", ")}. Refresh and select unpaid months only.`,
        },
        { status: 409 }
      )
    }

    const promo = calculatePaymentPromo(months, MONTHLY_DUES_RATE)
    const computedTotal = promo.totalDue
    const amountReceived =
      typeof input.amount_received === "number"
        ? input.amount_received
        : computedTotal
    if (amountReceived < computedTotal) {
      return Response.json(
        {
          error: `Amount received (${amountReceived.toFixed(2)}) cannot be less than the total due (${computedTotal.toFixed(2)}).`,
        },
        { status: 400 }
      )
    }
    const change = Number((amountReceived - computedTotal).toFixed(2))

    const now = Date.now()
    const manilaDate = new Date(now).toLocaleDateString("en-CA", {
      timeZone: "Asia/Manila",
    })
    const reference_no = `OR-${manilaDate.replaceAll("-", "")}-${randomUUID()
      .slice(0, 6)
      .toUpperCase()}`
    const paymentId = `pay_${now}_${randomUUID().slice(0, 6)}`
    const logId = `log_${now}_${randomUUID().slice(0, 6)}`
    const collectorName = session.name || session.email
    const applicable_period = formatMonthsLabel(months)
    const description = "Monthly HOA Dues"
    const promoTag = promo.hasPromo
      ? `1-Year Promo (${promo.subtotal} - ${promo.discount})`
      : ""
    const noteParts = [input.notes, promoTag].filter(Boolean)
    const notes = noteParts.length
      ? `${noteParts.join(" · ")} (Terminal collection)`
      : "Terminal collection"

    const snapshot = {
      reference_no,
      description,
      applicable_period,
      amount: computedTotal,
      subtotal: promo.subtotal,
      discount: promo.discount,
      promo_free_months: promo.promoFreeMonths,
      amount_received: amountReceived,
      change,
      paid_at: manilaDate,
      status: "Paid" as const,
      notes,
    }

    // Auto-update the collector visit status after a successful collection.
    const billingMonth = currentBillingMonthLabel(new Date(now))
    const duesAfterPayment = summarizeResidenceDues(
      [
        ...Object.values(payments).flatMap((p) =>
          p && typeof p === "object"
            ? [
                {
                  status: String(p.status ?? ""),
                  applicable_period: String(p.applicable_period ?? ""),
                  period_from:
                    typeof p.period_from === "string" ? p.period_from : undefined,
                  period_to:
                    typeof p.period_to === "string" ? p.period_to : undefined,
                  months: Array.isArray(p.months)
                    ? (p.months as unknown[]).filter(
                        (m): m is string => typeof m === "string"
                      )
                    : undefined,
                },
              ]
            : []
        ),
        { status: "Paid", months },
      ],
      billingMonth
    )
    const previousStatus = parseCollectorStatusRecord(residence.collector_status)
    const statusLogId = `cstat_${now}_${randomUUID().slice(0, 6)}`
    const autoStatus: CollectorStatusRecord = {
      status: duesAfterPayment.overdue_months.length ? "Partially Paid" : "Paid",
      notes: `Collected ${reference_no} (${applicable_period})${
        duesAfterPayment.overdue_months.length
          ? ` - ${duesAfterPayment.overdue_months.length} overdue month(s) remaining`
          : ""
      }`,
      month: billingMonth,
      updated_at: now,
      updated_by_id: session.userId,
      updated_by_name: collectorName,
      auto: true,
    }

    await residenceRef.update({
      [`payments/${paymentId}`]: {
        ...snapshot,
        months,
        period_from: months[0],
        period_to: months[months.length - 1],
        source: "terminal",
        added_by: collectorName,
        collector_id: session.userId,
        created_at: now,
        logs: {
          [logId]: {
            action: "Created",
            actor_name: collectorName,
            actor_id: session.userId,
            created_at: now,
            summary: `Terminal payment ${reference_no} (${applicable_period})`,
            data: snapshot,
          },
        },
      },
      [`logs/${logId}`]: {
        action: "Payment Recorded",
        details: `Terminal payment ${reference_no} (${applicable_period}) - PHP ${computedTotal.toLocaleString(
          "en-PH",
          { minimumFractionDigits: 2 }
        )} [Paid] collected by ${collectorName}.`,
        actor_name: collectorName,
        actor_id: session.userId,
        created_at: now,
      },
      collector_status: autoStatus,
      [`collector_status_logs/${statusLogId}`]: {
        ...autoStatus,
        previous_status: previousStatus?.status ?? "",
      },
      updated_at: now,
      updated_by: session.userId,
    })

    const overdueRemaining = duesAfterPayment.overdue_months.length
    const isGoodStanding = residence.dues_exempt === true || overdueRemaining === 0
    const standingLabel = isGoodStanding
      ? "GOOD STANDING (Q)"
      : overdueRemaining >= 3
        ? "DELINQUENT"
        : "LATE"

    return Response.json({
      success: true,
      receipt: {
        payment_id: paymentId,
        reference_no,
        applicable_period,
        months,
        amount: computedTotal,
        subtotal: promo.subtotal,
        discount: promo.discount,
        promo_free_months: promo.promoFreeMonths,
        amount_received: amountReceived,
        change,
        paid_at: manilaDate,
        created_at: now,
        status: "Paid",
        channel: "Field Collector (Cash)",
        good_standing: isGoodStanding,
        standing: standingLabel,
        overdue_remaining: overdueRemaining,
        collector_name: collectorName,
        notes,
      },
    })
  } catch (error) {
    console.error("Unable to record terminal payment", error)
    return Response.json(
      { error: "Unable to record payment. Please try again." },
      { status: 500 }
    )
  }
}
