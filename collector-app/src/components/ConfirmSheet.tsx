import React from "react"
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { Feather } from "@expo/vector-icons"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { formatManilaDateTime } from "../lib/date-format"
import {
  formatMonthsLabel,
  type PaymentPromoBreakdown,
} from "../lib/payment-months"
import { theme } from "../lib/theme"
import {
  MONTHLY_DUES_RATE,
  residenceAddress,
  type TerminalResidence,
} from "../lib/types"

const MONO = Platform.select({ ios: "Courier", android: "monospace", default: "monospace" })

export function ConfirmSheet({
  open,
  submitting,
  selectedResidence,
  sortedMonths,
  collectorName,
  systemName,
  now,
  notes,
  promo,
  totalDue,
  receivedValue,
  changeAmount,
  submitError,
  peso,
  onClose,
  onConfirm,
}: {
  open: boolean
  submitting: boolean
  selectedResidence: TerminalResidence | null
  sortedMonths: string[]
  collectorName: string
  systemName: string
  now: Date
  notes: string
  promo: PaymentPromoBreakdown
  totalDue: number
  receivedValue: number
  changeAmount: number
  submitError: string
  peso: (value: number) => string
  onClose: () => void
  onConfirm: () => void
}) {
  const insets = useSafeAreaInsets()

  return (
    <Modal
      visible={open}
      animationType="slide"
      onRequestClose={() => {
        if (!submitting) onClose()
      }}
    >
      <View
        style={[
          styles.root,
          { paddingTop: Math.max(insets.top, 12) },
        ]}
      >
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <Feather name="file-text" size={18} color={theme.emeraldDark} />
            <Text style={styles.title}>Confirm Payment</Text>
          </View>
          <Text style={styles.description}>
            Review all transaction details. When confirmed, this will record as{" "}
            <Text style={styles.bold}>Paid</Text> and launch direct printing.
          </Text>
        </View>

        {selectedResidence ? (
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.content}
          >
            <View style={styles.section}>
              <Text style={styles.mutedLabel}>Resident</Text>
              <Text style={styles.residentName}>{selectedResidence.name}</Text>
              <Text style={styles.mutedSub}>
                {selectedResidence.registration_no} ·{" "}
                {residenceAddress(selectedResidence) || "No address"}
              </Text>
            </View>

            <View style={styles.separator} />

            <View style={styles.section}>
              <Text style={styles.mutedLabel}>
                Applicable Months ({sortedMonths.length})
              </Text>
              <View style={styles.chipsWrap}>
                {sortedMonths.map((m) => (
                  <View key={m} style={styles.chip}>
                    <Text style={styles.chipText}>{m}</Text>
                  </View>
                ))}
              </View>
              <Text style={styles.mutedSub}>
                Period: {formatMonthsLabel(sortedMonths)}
              </Text>
            </View>

            <View style={styles.separator} />

            <View style={styles.metaGrid}>
              <View style={styles.metaRow}>
                <Text style={styles.mutedLabel}>Status</Text>
                <View style={styles.paidBadge}>
                  <Text style={styles.paidBadgeText}>Paid</Text>
                </View>
              </View>

              <View style={styles.metaRow}>
                <Text style={styles.mutedLabel}>Collector</Text>
                <Text style={styles.metaValue}>{collectorName}</Text>
              </View>

              <View style={styles.metaRow}>
                <Text style={styles.mutedLabel}>System</Text>
                <Text style={[styles.metaValue, styles.systemAccent]}>
                  {systemName}
                </Text>
              </View>

              <View style={styles.metaRow}>
                <Text style={styles.mutedLabel}>Date &amp; Time</Text>
                <Text style={styles.metaValue}>
                  {formatManilaDateTime(now)}
                </Text>
              </View>

              {notes ? (
                <View style={styles.metaRow}>
                  <Text style={styles.mutedLabel}>Notes</Text>
                  <Text style={styles.metaValue}>{notes}</Text>
                </View>
              ) : null}
            </View>

            <View style={styles.separator} />

            <View style={styles.totalsBlock}>
              {promo.hasPromo ? (
                <>
                  <View style={styles.metaRow}>
                    <Text style={styles.mutedLabel}>
                      Subtotal ({sortedMonths.length} ×{" "}
                      {peso(MONTHLY_DUES_RATE)})
                    </Text>
                    <Text style={styles.monoStrong}>{peso(promo.subtotal)}</Text>
                  </View>
                  <View style={styles.metaRow}>
                    <Text style={styles.promoLabel}>
                      1-Year Promo ({promo.promoYears.join(", ")} · -
                      {promo.promoFreeMonths} mos.)
                    </Text>
                    <Text style={styles.promoValue}>
                      -{peso(promo.discount)}
                    </Text>
                  </View>
                </>
              ) : null}

              <View style={styles.metaRow}>
                <Text style={styles.totalLabel}>
                  {promo.hasPromo
                    ? `Total Due (${peso(promo.subtotal)} - ${peso(promo.discount)})`
                    : `Total Due (${sortedMonths.length} × ${peso(MONTHLY_DUES_RATE)})`}
                </Text>
                <Text style={styles.totalAmount}>{peso(totalDue)}</Text>
              </View>

              <View style={styles.metaRow}>
                <Text style={styles.mutedLabel}>Amount Received</Text>
                <Text style={styles.receivedAmount}>
                  {peso(Number.isFinite(receivedValue) ? receivedValue : 0)}
                </Text>
              </View>

              <View style={styles.metaRow}>
                <Text style={styles.changeLabel}>Change</Text>
                <Text style={styles.changeAmount}>
                  {peso(Math.max(0, changeAmount))}
                </Text>
              </View>
            </View>

            {submitError ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{submitError}</Text>
              </View>
            ) : null}
          </ScrollView>
        ) : null}

        <View
          style={[
            styles.footer,
            { paddingBottom: Math.max(insets.bottom, 14) },
          ]}
        >
          <Pressable
            disabled={submitting}
            onPress={onClose}
            style={[styles.cancelBtn, submitting && styles.disabled]}
          >
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </Pressable>

          <Pressable
            disabled={submitting}
            onPress={onConfirm}
            style={[styles.confirmBtn, submitting && styles.disabled]}
          >
            {submitting ? (
              <ActivityIndicator size="small" color={theme.primaryForeground} />
            ) : (
              <Feather
                name="printer"
                size={16}
                color={theme.primaryForeground}
              />
            )}
            <Text style={styles.confirmBtnText}>
              {submitting ? "Processing…" : "Confirm & Print"}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.background,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
    gap: 4,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.foreground,
  },
  description: {
    fontSize: 12,
    color: theme.mutedForeground,
    lineHeight: 17,
  },
  bold: {
    fontWeight: "700",
    color: theme.foreground,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 28,
    gap: 12,
  },
  section: {
    gap: 4,
  },
  mutedLabel: {
    fontSize: 12,
    color: theme.mutedForeground,
  },
  residentName: {
    fontSize: 15,
    fontWeight: "700",
    color: theme.foreground,
  },
  mutedSub: {
    fontSize: 12,
    color: theme.mutedForeground,
  },
  separator: {
    height: 1,
    backgroundColor: theme.border,
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginVertical: 4,
  },
  chip: {
    backgroundColor: theme.muted,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  chipText: {
    fontSize: 11,
    fontWeight: "600",
    color: theme.foreground,
  },
  metaGrid: {
    gap: 8,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  metaValue: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.foreground,
    textAlign: "right",
    flexShrink: 1,
  },
  systemAccent: {
    color: theme.emeraldDark,
    fontWeight: "700",
  },
  paidBadge: {
    backgroundColor: theme.emerald,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
  paidBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#ffffff",
  },
  totalsBlock: {
    gap: 8,
  },
  monoStrong: {
    fontFamily: MONO,
    fontSize: 12,
    fontWeight: "700",
    color: theme.foreground,
  },
  promoLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.emeraldDark,
    flexShrink: 1,
  },
  promoValue: {
    fontFamily: MONO,
    fontSize: 12,
    fontWeight: "700",
    color: theme.emeraldDark,
  },
  totalLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: theme.foreground,
    flexShrink: 1,
  },
  totalAmount: {
    fontFamily: MONO,
    fontSize: 20,
    fontWeight: "900",
    color: theme.emeraldDark,
  },
  receivedAmount: {
    fontFamily: MONO,
    fontSize: 14,
    fontWeight: "700",
    color: theme.foreground,
  },
  changeLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.emeraldDark,
  },
  changeAmount: {
    fontFamily: MONO,
    fontSize: 14,
    fontWeight: "900",
    color: theme.emeraldDark,
  },
  errorBox: {
    backgroundColor: theme.destructiveBg,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  errorText: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.destructive,
  },
  footer: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: theme.border,
    backgroundColor: theme.background,
  },
  cancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.border,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: "600",
    color: theme.foreground,
  },
  confirmBtn: {
    flex: 1,
    height: 46,
    borderRadius: 10,
    backgroundColor: theme.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  confirmBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.primaryForeground,
  },
  disabled: {
    opacity: 0.55,
  },
})
