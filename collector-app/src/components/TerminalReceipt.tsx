import React from "react"
import { Platform, StyleSheet, Text, View } from "react-native"
import {
  formatManilaDateShort,
  formatManilaDateWithTime,
} from "../lib/date-format"
import { resolvePaymentReceiptBreakdown } from "../lib/payment-months"
import { theme } from "../lib/theme"
import { type SystemSettings, type TerminalReceiptData } from "../lib/types"

const MONO = Platform.select({
  ios: "Courier",
  android: "monospace",
  default: "monospace",
})

function formatPesoDisplay(value: number, rawSymbol?: string): string {
  const trimmed = (rawSymbol ?? "").trim()
  const prefix =
    !trimmed || trimmed.toUpperCase() === "PHP"
      ? "₱"
      : /^[A-Za-z]+$/.test(trimmed)
        ? `${trimmed} `
        : trimmed
  try {
    return `${prefix}${value.toLocaleString("en-PH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`
  } catch {
    return `${prefix}${value.toFixed(2)}`
  }
}

function FieldRow({
  label,
  value,
  strong,
}: {
  label: string
  value: string
  strong?: boolean
}) {
  return (
    <View style={styles.fieldRow}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={[styles.fieldValue, strong && styles.strong]}>{value}</Text>
    </View>
  )
}

function DoubleLine() {
  return (
    <Text style={styles.ruleLine} numberOfLines={1} ellipsizeMode="clip">
      ================================================
    </Text>
  )
}

function DashedLine() {
  return (
    <Text style={styles.ruleLine} numberOfLines={1} ellipsizeMode="clip">
      ------------------------------------------------
    </Text>
  )
}

export function TerminalReceipt({
  data,
  settings,
}: {
  data: TerminalReceiptData
  settings?: SystemSettings
}) {
  const issued = new Date(data.created_at)
  const dateTime = formatManilaDateWithTime(issued)
  const dateOnly = formatManilaDateShort(issued)
  const { subtotal, discount, promoFreeMonths, perMonth } =
    resolvePaymentReceiptBreakdown(data)

  const systemName = settings?.system_name || "UHVHAI"
  const subName = settings?.sub_name || "UNITED HILLCREST VILLAGE"
  const assocName =
    settings?.association_name || "Homeowners Association, Inc."
  const address = settings?.address || "Brgy. Congress 173, North Caloocan"
  const symbol = settings?.currency_symbol
  const channel = data.channel || "Field Collector (Cash)"
  const residentName = (data.residence.name || "—").toUpperCase()
  const paidBy = data.residence.ownership || "Owner"
  const standing = data.standing || "GOOD STANDING (Q)"
  const isGoodStanding = data.good_standing !== false
  const stubAddress =
    data.residence.stub_address || data.residence.address || "—"

  return (
    <View style={styles.paper}>
      <DoubleLine />
      <View style={styles.center}>
        <Text style={styles.systemName}>{systemName}</Text>
        {subName ? <Text style={styles.subName}>{subName}</Text> : null}
        {assocName ? <Text style={styles.smallText}>{assocName}</Text> : null}
        <Text style={styles.smallText}>Since 1990</Text>
        {address ? <Text style={styles.smallText}>{address}</Text> : null}
      </View>

      <DashedLine />
      <View style={styles.center}>
        <Text style={styles.officialTitle}>OFFICIAL RECEIPT</Text>
        <Text style={styles.smallText}>Monthly HOA Dues</Text>
      </View>
      <DashedLine />

      <FieldRow label="OR #:" value={data.reference_no} strong />
      <FieldRow label="Date:" value={dateTime} />
      <FieldRow
        label="Status:"
        value={`*** ${data.status.toUpperCase()} ***`}
        strong
      />
      <FieldRow label="Channel:" value={channel} />

      <DashedLine />
      <FieldRow label="Resident:" value={residentName} strong />
      <FieldRow label="DHSUD-NCR:" value={data.residence.registration_no} />
      <FieldRow label="Address:" value={data.residence.address || "—"} />
      <FieldRow label="Paid By:" value={paidBy} />

      <DashedLine />
      <Text style={styles.sectionLabel}>
        Covered Months ({data.months.length}):
      </Text>
      <View style={styles.monthsList}>
        {data.months.map((month) => (
          <View key={month} style={styles.splitRow}>
            <Text style={styles.monthText}>  {month}</Text>
            <Text style={styles.monthText}>
              {formatPesoDisplay(perMonth, symbol)}
            </Text>
          </View>
        ))}
      </View>

      {discount > 0 ? (
        <View style={styles.promoBlock}>
          <View style={styles.splitRow}>
            <Text style={styles.fieldLabel}>Subtotal:</Text>
            <Text style={styles.monthText}>
              {formatPesoDisplay(subtotal, symbol)}
            </Text>
          </View>
          <View style={styles.splitRow}>
            <Text style={styles.fieldLabel}>
              Promo (-{promoFreeMonths} mos):
            </Text>
            <Text style={styles.monthText}>
              -{formatPesoDisplay(discount, symbol)}
            </Text>
          </View>
        </View>
      ) : null}

      <DashedLine />
      <View style={styles.splitRow}>
        <Text style={styles.totalText}>TOTAL PAID:</Text>
        <Text style={styles.totalText}>
          {formatPesoDisplay(data.amount, symbol)}
        </Text>
      </View>
      <FieldRow label="Standing:" value={standing} strong />
      <FieldRow label="Collector:" value={data.collector_name} />

      <DashedLine />
      <View style={styles.center}>
        <Text style={styles.copyNote}>Homeowner&apos;s Copy - Keep Safe</Text>
      </View>
      <DoubleLine />

      {/* Tear-off divider */}
      <View style={styles.tearContainer}>
        <Text style={styles.tearText} numberOfLines={1} ellipsizeMode="clip">
          - - - ✂ TEAR HERE (RAFFLE STUB) - - -
        </Text>
      </View>

      {/* Raffle Stub */}
      <DoubleLine />
      <View style={styles.center}>
        <Text style={styles.raffleTitle}>
          {systemName} EVENT RAFFLE TICKET
        </Text>
        <Text style={styles.smallText}>(Quarterly / Fiesta / Xmas)</Text>
      </View>
      <DashedLine />

      <FieldRow label="TICKET #:" value={data.reference_no} strong />
      <FieldRow label="Name:" value={residentName} strong />
      <FieldRow label="Address:" value={stubAddress} />
      <FieldRow label="DHSUD-NCR:" value={data.residence.registration_no} />
      <FieldRow
        label="Status:"
        value={isGoodStanding ? `${standing} ✓` : standing}
        strong
      />
      <FieldRow label="Date:" value={dateOnly} />

      <DashedLine />
      <View style={styles.center}>
        <Text style={styles.stubFooter}>Drop this stub at the HOA</Text>
        <Text style={styles.stubFooter}>Raffle Box during HOA Events.</Text>
        <Text style={styles.stubFooter}>Valid for Good Standing only.</Text>
      </View>
      <DoubleLine />
    </View>
  )
}

const styles = StyleSheet.create({
  paper: {
    width: "100%",
    backgroundColor: theme.receiptPaper,
    paddingHorizontal: 14,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: "#e5e5e5",
  },
  center: {
    alignItems: "center",
    paddingVertical: 2,
  },
  ruleLine: {
    fontFamily: MONO,
    fontSize: 10,
    color: "#737373",
    letterSpacing: -0.3,
    marginVertical: 3,
  },
  systemName: {
    fontFamily: MONO,
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 1.5,
    color: "#171717",
  },
  subName: {
    fontFamily: MONO,
    fontSize: 10.5,
    fontWeight: "700",
    textTransform: "uppercase",
    color: "#171717",
    textAlign: "center",
    marginTop: 2,
  },
  smallText: {
    fontFamily: MONO,
    fontSize: 10,
    color: theme.receiptText,
    textAlign: "center",
    lineHeight: 15,
  },
  officialTitle: {
    fontFamily: MONO,
    fontSize: 11.5,
    fontWeight: "700",
    letterSpacing: 1,
    color: "#171717",
  },
  fieldRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    marginVertical: 1.5,
  },
  fieldLabel: {
    fontFamily: MONO,
    fontSize: 10.5,
    color: theme.receiptMuted,
    minWidth: 74,
  },
  fieldValue: {
    fontFamily: MONO,
    fontSize: 10.5,
    color: theme.receiptText,
    flex: 1,
  },
  strong: {
    fontWeight: "700",
    color: "#171717",
  },
  sectionLabel: {
    fontFamily: MONO,
    fontSize: 10.5,
    color: theme.receiptText,
    marginBottom: 2,
  },
  monthsList: {
    marginBottom: 2,
  },
  splitRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    marginVertical: 1.5,
  },
  monthText: {
    fontFamily: MONO,
    fontSize: 10.5,
    color: theme.receiptText,
  },
  promoBlock: {
    marginTop: 2,
  },
  totalText: {
    fontFamily: MONO,
    fontSize: 12,
    fontWeight: "900",
    color: "#171717",
  },
  copyNote: {
    fontFamily: MONO,
    fontSize: 10.5,
    fontWeight: "700",
    color: theme.receiptText,
    textAlign: "center",
  },
  tearContainer: {
    alignItems: "center",
    paddingVertical: 10,
  },
  tearText: {
    fontFamily: MONO,
    fontSize: 10,
    color: theme.receiptMuted,
    letterSpacing: 0.4,
  },
  raffleTitle: {
    fontFamily: MONO,
    fontSize: 11,
    fontWeight: "800",
    color: "#171717",
    textAlign: "center",
  },
  stubFooter: {
    fontFamily: MONO,
    fontSize: 10,
    color: theme.receiptText,
    textAlign: "center",
    lineHeight: 15,
  },
})
