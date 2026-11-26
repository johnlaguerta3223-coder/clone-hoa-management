import React from "react"
import { Platform, StyleSheet, Text, View } from "react-native"
import { formatManilaDateShort, formatManilaTime } from "../lib/date-format"
import { resolvePaymentReceiptBreakdown } from "../lib/payment-months"
import { theme } from "../lib/theme"
import {
  formatReceiptCurrencyLabel,
  type SystemSettings,
  type TerminalReceiptData,
} from "../lib/types"

const MONO = Platform.select({ ios: "Courier", android: "monospace", default: "monospace" })

function Row({
  label,
  value,
  strong,
}: {
  label: string
  value: string
  strong?: boolean
}) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, strong && styles.rowValueStrong]}>
        {value}
      </Text>
    </View>
  )
}

function Divider() {
  return <View style={styles.divider} />
}

export function TerminalReceipt({
  data,
  settings,
}: {
  data: TerminalReceiptData
  settings?: SystemSettings
}) {
  const issued = new Date(data.created_at)
  const date = formatManilaDateShort(issued)
  const time = formatManilaTime(issued)
  const { subtotal, discount, promoFreeMonths, perMonth } =
    resolvePaymentReceiptBreakdown(data)

  const systemName = settings?.system_name || "UHVHAI"
  const subName = settings?.sub_name || "United Homeowners of Vista Verde"
  const assocName =
    settings?.association_name || "Executive Village Association Inc."
  const address = settings?.address || "Barangay 173, Caloocan City"
  const symbol = settings?.currency_symbol || "PHP"

  return (
    <View style={styles.paper}>
      <View style={styles.center}>
        <Text style={styles.systemName}>{systemName}</Text>
        {subName ? <Text style={styles.subName}>{subName}</Text> : null}
        {assocName ? <Text style={styles.smallText}>{assocName}</Text> : null}
        {address ? <Text style={styles.smallText}>{address}</Text> : null}
        <Divider />
        <Text style={styles.officialTitle}>OFFICIAL RECEIPT</Text>
        <Text style={styles.smallText}>Monthly HOA Dues</Text>
      </View>

      <Divider />
      <Row label="OR #" value={data.reference_no} strong />
      <Row label="Date" value={date} />
      <Row label="Time" value={time} />
      <Row label="Status" value={`*** ${data.status.toUpperCase()} ***`} strong />

      <Divider />
      <Row label="Resident" value={data.residence.name} strong />
      <Row label="Reg. No." value={data.residence.registration_no} />
      <Row label="Address" value={data.residence.address || "—"} />

      <Divider />
      <Text style={styles.monthsHeader}>
        Applicable months ({data.months.length})
      </Text>
      <View style={styles.monthsList}>
        {data.months.map((month) => (
          <View key={month} style={styles.row}>
            <Text style={styles.monthText}>{month}</Text>
            <Text style={styles.monthText}>
              {formatReceiptCurrencyLabel(perMonth, symbol)}
            </Text>
          </View>
        ))}
      </View>
      <Row label="Period" value={data.applicable_period} />

      <Divider />
      {discount > 0 ? (
        <View style={styles.promoBlock}>
          <Row
            label="Subtotal"
            value={formatReceiptCurrencyLabel(subtotal, symbol)}
          />
          <Row
            label={`Promo (-${promoFreeMonths} mos.)`}
            value={`-${formatReceiptCurrencyLabel(discount, symbol)}`}
          />
        </View>
      ) : null}

      <View style={styles.totalRow}>
        <Text style={styles.totalText}>TOTAL PAID</Text>
        <Text style={styles.totalText}>
          {formatReceiptCurrencyLabel(data.amount, symbol)}
        </Text>
      </View>

      {typeof data.amount_received === "number" ? (
        <View style={styles.cashBlock}>
          <Row
            label="Cash Received"
            value={formatReceiptCurrencyLabel(data.amount_received, symbol)}
          />
          <Row
            label="Change"
            value={formatReceiptCurrencyLabel(
              typeof data.change === "number"
                ? data.change
                : Math.max(0, data.amount_received - data.amount),
              symbol
            )}
            strong
          />
        </View>
      ) : null}

      <Divider />
      <Row label="Collector" value={data.collector_name} strong />
      {data.notes ? <Row label="Notes" value={data.notes} /> : null}

      <Divider />
      <View style={styles.center}>
        <Text style={styles.thankYou}>Thank you for your payment!</Text>
        <Text style={styles.smallText}>
          Please keep this receipt for your records.
        </Text>
        <Text style={styles.barcode}>||| || ||| | |||| ||</Text>
        <Text style={styles.smallText}>{data.reference_no}</Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  paper: {
    width: "100%",
    backgroundColor: theme.receiptPaper,
    paddingHorizontal: 16,
    paddingVertical: 20,
    borderWidth: 1,
    borderColor: "#e5e5e5",
  },
  center: {
    alignItems: "center",
  },
  systemName: {
    fontFamily: MONO,
    fontSize: 15,
    fontWeight: "900",
    letterSpacing: 2,
    color: "#171717",
  },
  subName: {
    fontFamily: MONO,
    fontSize: 10,
    fontWeight: "700",
    textTransform: "uppercase",
    color: theme.receiptText,
    textAlign: "center",
    marginTop: 2,
  },
  smallText: {
    fontFamily: MONO,
    fontSize: 10,
    color: theme.receiptText,
    textAlign: "center",
  },
  officialTitle: {
    fontFamily: MONO,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 2,
    color: "#171717",
  },
  divider: {
    width: "100%",
    borderTopWidth: 1,
    borderStyle: "dashed",
    borderColor: "#a3a3a3",
    marginVertical: 8,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 10,
    marginVertical: 1,
  },
  rowLabel: {
    fontFamily: MONO,
    fontSize: 11,
    color: theme.receiptMuted,
  },
  rowValue: {
    fontFamily: MONO,
    fontSize: 11,
    color: theme.receiptText,
    textAlign: "right",
    flexShrink: 1,
  },
  rowValueStrong: {
    fontWeight: "700",
    color: "#171717",
  },
  monthsHeader: {
    fontFamily: MONO,
    fontSize: 11,
    color: theme.receiptMuted,
    marginBottom: 4,
  },
  monthsList: {
    marginBottom: 4,
  },
  monthText: {
    fontFamily: MONO,
    fontSize: 11,
    color: theme.receiptText,
  },
  promoBlock: {
    marginBottom: 4,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 2,
  },
  totalText: {
    fontFamily: MONO,
    fontSize: 14,
    fontWeight: "900",
    color: "#171717",
  },
  cashBlock: {
    marginTop: 4,
  },
  thankYou: {
    fontFamily: MONO,
    fontSize: 10,
    fontWeight: "700",
    color: theme.receiptText,
  },
  barcode: {
    fontFamily: MONO,
    fontSize: 11,
    letterSpacing: 3,
    color: "#171717",
    marginTop: 8,
  },
})
