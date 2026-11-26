import React from "react"
import {
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native"
import { Feather } from "@expo/vector-icons"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import {
  BILLING_MONTHS,
  calculatePaymentPromo,
  formatMonthsLabel,
  type PaymentPromoBreakdown,
} from "../lib/payment-months"
import { theme } from "../lib/theme"
import {
  MONTHLY_DUES_RATE,
  residenceAddress,
  type ResidenceOption,
  type TerminalResidence,
} from "../lib/types"
import { CollectorStatusBadge } from "./CollectorStatusBadge"
import { MonthPicker } from "./MonthPicker"
import { ResidentSearchModal } from "./ResidentSearchModal"
import { StatusPanel } from "./StatusPanel"

const MONO = Platform.select({ ios: "Courier", android: "monospace", default: "monospace" })

export function PaymentForm({
  residenceId,
  selectedResidence,
  residenceOptions,
  selectedStreet,
  year,
  months,
  sortedMonths,
  promo,
  totalDue,
  amountReceived,
  hasReceivedInput,
  receivedValue,
  isAmountShort,
  changeAmount,
  notes,
  formError,
  peso,
  currentMonth,
  overdueOnly,
  overdueCount,
  refreshing,
  onRefresh,
  onToggleOverdueOnly,
  onClearStreet,
  onSelectResidence,
  onYearChange,
  onToggleMonth,
  onSelectManyMonths,
  onAmountReceivedChange,
  onNotesChange,
  onReset,
  onSubmit,
}: {
  residenceId: string
  selectedResidence: TerminalResidence | null
  residenceOptions: ResidenceOption[]
  selectedStreet: string
  year: string
  months: string[]
  sortedMonths: string[]
  promo: PaymentPromoBreakdown
  totalDue: number
  amountReceived: string
  hasReceivedInput: boolean
  receivedValue: number
  isAmountShort: boolean
  changeAmount: number
  notes: string
  formError: string
  peso: (value: number) => string
  currentMonth: string
  overdueOnly: boolean
  overdueCount: number
  refreshing: boolean
  onRefresh: () => void
  onToggleOverdueOnly: () => void
  onClearStreet: () => void
  onSelectResidence: (id: string) => void
  onYearChange: (year: string) => void
  onToggleMonth: (month: string) => void
  onSelectManyMonths: (list: string[], select: boolean) => void
  onAmountReceivedChange: (value: string) => void
  onNotesChange: (value: string) => void
  onReset: () => void
  onSubmit: () => void
}) {
  const insets = useSafeAreaInsets()

  const unpaidCount = selectedResidence
    ? BILLING_MONTHS.length -
      selectedResidence.paid_months.length -
      selectedResidence.pending_months.length
    : 0

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Street Filter Pill */}
        {selectedStreet ? (
          <View style={styles.streetPill}>
            <Text style={styles.streetPillName} numberOfLines={1}>
              {selectedStreet}
            </Text>
            <Pressable onPress={onClearStreet} style={styles.clearStreetBtn}>
              <Feather name="x" size={13} color={theme.mutedForeground} />
              <Text style={styles.clearStreetText}>Clear</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Resident search */}
        <View style={styles.field}>
          <ResidentSearchModal
            value={residenceId}
            options={residenceOptions}
            placeholder={
              overdueOnly
                ? "Search overdue resident…"
                : selectedStreet
                  ? `Search resident in ${selectedStreet}…`
                  : "Search resident..."
            }
            onSelect={onSelectResidence}
          />

          <View style={styles.overdueFilterRow}>
            <Pressable
              onPress={onToggleOverdueOnly}
              style={[
                styles.overdueChip,
                overdueOnly && styles.overdueChipActive,
              ]}
            >
              <Feather
                name="alert-triangle"
                size={12}
                color={overdueOnly ? "#ffffff" : "#b91c1c"}
              />
              <Text
                style={[
                  styles.overdueChipText,
                  overdueOnly && styles.overdueChipTextActive,
                ]}
              >
                Overdue only ({overdueCount})
              </Text>
            </Pressable>
            <Text style={styles.overdueHint}>
              Unpaid before {currentMonth}
            </Text>
          </View>
        </View>

        {/* Resident Detail Card */}
        {selectedResidence ? (
          <View style={styles.residentCard}>
            <View style={styles.residentTop}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.regNo}>
                  {selectedResidence.registration_no}
                </Text>
                <Text style={styles.resName}>{selectedResidence.name}</Text>
              </View>
              <CollectorStatusBadge status={selectedResidence.status} />
            </View>

            <Text style={styles.addressLine}>
              {residenceAddress(selectedResidence) || "No address on file"}
            </Text>

            {selectedResidence.overdue_months.length > 0 ? (
              <View style={styles.overdueAlert}>
                <View style={styles.overdueAlertHeader}>
                  <Feather name="alert-triangle" size={14} color="#b91c1c" />
                  <Text style={styles.overdueAlertTitle}>
                    Overdue: {selectedResidence.overdue_months.length}{" "}
                    {selectedResidence.overdue_months.length === 1
                      ? "month"
                      : "months"}{" "}
                    (
                    {peso(
                      calculatePaymentPromo(
                        selectedResidence.overdue_months,
                        MONTHLY_DUES_RATE
                      ).totalDue
                    )}
                    )
                  </Text>
                </View>
                <Text style={styles.overdueAlertBody}>
                  {selectedResidence.previous_month_unpaid
                    ? `Previous month (${selectedResidence.previous_month}) not paid. `
                    : ""}
                  {formatMonthsLabel(selectedResidence.overdue_months)}
                </Text>
                <Pressable
                  onPress={() =>
                    onSelectManyMonths(selectedResidence.overdue_months, true)
                  }
                  style={styles.selectOverdueBtn}
                >
                  <Text style={styles.selectOverdueBtnText}>
                    Select overdue months
                  </Text>
                </Pressable>
              </View>
            ) : null}

            <View style={styles.paidSummaryRow}>
              <Text style={styles.paidSummaryText}>
                Paid : {selectedResidence.paid_months.length}{" "}
                {selectedResidence.paid_months.length <= 1 ? "month" : "months"}
              </Text>
              <Text style={styles.paidSummaryText}>
                Unpaid : {unpaidCount} {unpaidCount <= 1 ? "month" : "months"}
              </Text>
            </View>
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <Feather name="home" size={28} color={theme.mutedForeground} />
            <Text style={styles.emptyCardText}>
              Search and select a resident to view unpaid months.
            </Text>
          </View>
        )}

        {/* Residence Status Panel */}
        {selectedResidence ? (
          <StatusPanel
            key={selectedResidence.id}
            residence={selectedResidence}
            currentMonth={currentMonth}
            onUpdated={onRefresh}
          />
        ) : null}

        {/* Month / Year selection */}
        <View style={styles.field}>
          <View style={styles.fieldLabelRow}>
            <Feather name="calendar" size={15} color={theme.foreground} />
            <Text style={styles.fieldLabel}>Applicable Months</Text>
          </View>
          <Text style={styles.smallMuted}>Paid months can't be selected</Text>

          <MonthPicker
            year={year}
            onYearChange={onYearChange}
            selected={months}
            disabled={!selectedResidence}
            paidMonths={selectedResidence?.paid_months ?? []}
            pendingMonths={selectedResidence?.pending_months ?? []}
            onToggle={onToggleMonth}
            onSelectMany={onSelectManyMonths}
          />

          {sortedMonths.length > 0 ? (
            <View style={styles.selectedSummaryRow}>
              <Text style={styles.selectedSummaryText}>
                {sortedMonths.length} month
                {sortedMonths.length > 1 ? "s" : ""} selected
              </Text>
              <Text style={styles.selectedSummaryText} numberOfLines={1}>
                {formatMonthsLabel(sortedMonths)}
              </Text>
            </View>
          ) : null}

          {promo.hasPromo ? (
            <View style={styles.promoAppliedBox}>
              <View style={styles.promoBadge}>
                <Text style={styles.promoBadgeText}>Promo</Text>
              </View>
              <Text style={styles.promoAppliedText}>
                1-Year Promo Applied ({promo.promoYears.join(", ")}): 12 months
                minus {promo.promoFreeMonths} months ({peso(promo.subtotal)} -{" "}
                {peso(promo.discount)} = {peso(totalDue)})
              </Text>
            </View>
          ) : (
            <Text style={styles.promoHint}>
              Promo: Select all 12 months of the same year for 2 months free (
              {peso(12 * MONTHLY_DUES_RATE)} - {peso(2 * MONTHLY_DUES_RATE)} ={" "}
              {peso(10 * MONTHLY_DUES_RATE)}).
            </Text>
          )}
        </View>

        {/* Auto-computed Total Due */}
        <View style={styles.totalDueCard}>
          <View style={styles.rowBetween}>
            <Text style={styles.mutedText}>Monthly Dues Rate</Text>
            <Text style={styles.monoBold}>
              {peso(MONTHLY_DUES_RATE)} / month
            </Text>
          </View>

          {promo.hasPromo ? (
            <View style={styles.promoBreakdown}>
              <View style={styles.rowBetween}>
                <Text style={styles.mutedText}>
                  Subtotal ({sortedMonths.length} × {peso(MONTHLY_DUES_RATE)})
                </Text>
                <Text style={styles.monoBold}>{peso(promo.subtotal)}</Text>
              </View>
              <View style={styles.rowBetween}>
                <Text style={styles.promoDiscountText}>
                  Promo (Less {promo.promoFreeMonths} months)
                </Text>
                <Text style={styles.promoDiscountMono}>
                  - {peso(promo.discount)}
                </Text>
              </View>
            </View>
          ) : null}

          <View style={styles.totalDueBottom}>
            <Text style={styles.totalDueLabel}>Total Due</Text>
            <View style={styles.totalDueRight}>
              <Text style={styles.totalDueSub}>
                {promo.hasPromo
                  ? `(${peso(promo.subtotal)} - ${peso(promo.discount)})`
                  : `(${sortedMonths.length} × ${peso(MONTHLY_DUES_RATE)})`}
              </Text>
              <Text style={styles.totalDueValue}>{peso(totalDue)}</Text>
            </View>
          </View>
        </View>

        {/* Amount Received */}
        <View style={styles.field}>
          <View style={styles.rowBetween}>
            <View style={styles.fieldLabelRow}>
              <Feather name="dollar-sign" size={15} color={theme.foreground} />
              <Text style={styles.fieldLabel}>Amount Received</Text>
            </View>
            {totalDue > 0 ? (
              <Pressable
                onPress={() => onAmountReceivedChange(String(totalDue))}
                style={styles.exactBtn}
              >
                <Text style={styles.exactBtnText}>Exact {peso(totalDue)}</Text>
              </Pressable>
            ) : null}
          </View>

          <View style={styles.amountInputWrap}>
            <Text style={styles.currencyPrefix}>PHP</Text>
            <TextInput
              value={amountReceived}
              onChangeText={(val) => {
                if (val.startsWith("-")) return
                onAmountReceivedChange(val.replace(/[^0-9.]/g, ""))
              }}
              keyboardType="decimal-pad"
              editable={Boolean(selectedResidence) && totalDue > 0}
              placeholder={totalDue > 0 ? totalDue.toFixed(2) : "0.00"}
              placeholderTextColor={theme.mutedForeground}
              style={[
                styles.amountInput,
                (!selectedResidence || totalDue <= 0) && styles.inputDisabled,
              ]}
            />
          </View>

          {totalDue > 0 && hasReceivedInput ? (
            isAmountShort ? (
              <Text style={styles.shortError}>
                Amount received cannot be less than total due (Short by{" "}
                {peso(
                  totalDue - (Number.isFinite(receivedValue) ? receivedValue : 0)
                )}
                )
              </Text>
            ) : (
              <View style={styles.changeBox}>
                <Text style={styles.changeLabel}>Change</Text>
                <Text style={styles.changeValue}>{peso(changeAmount)}</Text>
              </View>
            )
          ) : null}
        </View>

        {/* Notes */}
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Notes (optional)</Text>
          <TextInput
            value={notes}
            onChangeText={onNotesChange}
            maxLength={200}
            editable={Boolean(selectedResidence)}
            placeholder="e.g. Paid in cash"
            placeholderTextColor={theme.mutedForeground}
            style={[
              styles.notesInput,
              !selectedResidence && styles.inputDisabled,
            ]}
          />
        </View>

        {formError ? (
          <View style={styles.formErrorBox}>
            <Text style={styles.formErrorText}>{formError}</Text>
          </View>
        ) : null}
      </ScrollView>

      {/* Sticky Bottom Action Bar */}
      <View
        style={[
          styles.stickyBar,
          { paddingBottom: Math.max(insets.bottom, 12) },
        ]}
      >
        <View style={styles.stickySummary}>
          <View>
            <Text style={styles.stickyMonths}>
              {sortedMonths.length} month
              {sortedMonths.length === 1 ? "" : "s"}
            </Text>
            {promo.hasPromo ? (
              <Text style={styles.stickyPromo}>
                Promo: -{peso(promo.discount)}
              </Text>
            ) : null}
          </View>

          <View style={{ alignItems: "flex-end" }}>
            {promo.hasPromo ? (
              <Text style={styles.stickySubMath}>
                ({peso(promo.subtotal)} - {peso(promo.discount)})
              </Text>
            ) : null}
            <Text style={styles.stickyTotal}>{peso(totalDue)}</Text>
            {totalDue > 0 && hasReceivedInput && !isAmountShort ? (
              <Text style={styles.stickyChange}>Chg: {peso(changeAmount)}</Text>
            ) : null}
          </View>
        </View>

        <View style={styles.stickyButtons}>
          <Pressable
            onPress={onReset}
            accessibilityLabel="Clear form"
            style={styles.resetBtn}
          >
            <Feather name="rotate-ccw" size={18} color={theme.foreground} />
          </Pressable>

          <Pressable
            disabled={isAmountShort}
            onPress={onSubmit}
            style={[
              styles.reviewBtn,
              isAmountShort && styles.reviewBtnDisabled,
            ]}
          >
            <Feather
              name="credit-card"
              size={16}
              color={theme.primaryForeground}
            />
            <Text style={styles.reviewBtnText}>REVIEW &amp; PRINT</Text>
          </Pressable>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.background,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    marginTop: -6,
    overflow: "hidden",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 24,
    gap: 16,
  },
  streetPill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.muted,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  streetPillName: {
    fontSize: 13,
    fontWeight: "700",
    color: theme.foreground,
    flex: 1,
  },
  clearStreetBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    marginLeft: 8,
  },
  clearStreetText: {
    fontSize: 11,
    fontWeight: "600",
    color: theme.mutedForeground,
  },
  field: {
    gap: 8,
  },
  fieldLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: theme.foreground,
  },
  smallMuted: {
    fontSize: 12,
    color: theme.mutedForeground,
    opacity: 0.75,
  },
  overdueFilterRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  overdueChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#fecaca",
    backgroundColor: "#fef2f2",
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  overdueChipActive: {
    borderColor: "#dc2626",
    backgroundColor: "#dc2626",
  },
  overdueChipText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#b91c1c",
  },
  overdueChipTextActive: {
    color: "#ffffff",
  },
  overdueHint: {
    fontSize: 11,
    color: theme.mutedForeground,
  },
  residentCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.mutedLight,
    padding: 14,
    gap: 10,
  },
  residentTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
    paddingBottom: 10,
  },
  regNo: {
    fontSize: 11,
    color: theme.mutedForeground,
  },
  resName: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.foreground,
    textTransform: "uppercase",
    marginTop: 2,
  },
  addressLine: {
    fontSize: 12,
    color: theme.mutedForeground,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
    paddingBottom: 10,
  },
  overdueAlert: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#fecaca",
    backgroundColor: "#fef2f2",
    padding: 10,
    gap: 6,
  },
  overdueAlertHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  overdueAlertTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#b91c1c",
    flexShrink: 1,
  },
  overdueAlertBody: {
    fontSize: 11,
    color: "#b91c1c",
  },
  selectOverdueBtn: {
    alignSelf: "flex-start",
    backgroundColor: "#dc2626",
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  selectOverdueBtnText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#ffffff",
  },
  paidSummaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  paidSummaryText: {
    fontSize: 12,
    color: theme.mutedForeground,
    opacity: 0.75,
  },
  emptyCard: {
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: theme.border,
    padding: 24,
    alignItems: "center",
    gap: 8,
  },
  emptyCardText: {
    fontSize: 12,
    color: theme.mutedForeground,
    textAlign: "center",
  },
  selectedSummaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    marginTop: 4,
  },
  selectedSummaryText: {
    fontSize: 12,
    color: theme.foreground,
    flexShrink: 1,
  },
  promoAppliedBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.muted,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  promoBadge: {
    backgroundColor: theme.emerald,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  promoBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#ffffff",
  },
  promoAppliedText: {
    flex: 1,
    fontSize: 11,
    fontWeight: "600",
    color: theme.foreground,
  },
  promoHint: {
    fontSize: 11,
    color: theme.mutedForeground,
  },
  totalDueCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.muted,
    padding: 14,
    gap: 8,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  mutedText: {
    fontSize: 12,
    color: theme.mutedForeground,
  },
  monoBold: {
    fontFamily: MONO,
    fontSize: 12,
    fontWeight: "700",
    color: theme.foreground,
  },
  promoBreakdown: {
    borderTopWidth: 1,
    borderTopColor: theme.border,
    paddingTop: 8,
    gap: 4,
  },
  promoDiscountText: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.emeraldDark,
  },
  promoDiscountMono: {
    fontFamily: MONO,
    fontSize: 12,
    fontWeight: "700",
    color: theme.emeraldDark,
  },
  totalDueBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  totalDueLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.foreground,
  },
  totalDueRight: {
    alignItems: "flex-end",
  },
  totalDueSub: {
    fontFamily: MONO,
    fontSize: 10,
    color: theme.mutedForeground,
  },
  totalDueValue: {
    fontFamily: MONO,
    fontSize: 22,
    fontWeight: "900",
    color: theme.foreground,
  },
  exactBtn: {
    backgroundColor: theme.primary,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  exactBtnText: {
    fontSize: 11,
    fontWeight: "700",
    color: theme.primaryForeground,
  },
  amountInputWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 10,
    backgroundColor: theme.inputBg,
    paddingHorizontal: 12,
    height: 54,
  },
  currencyPrefix: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.mutedForeground,
    marginRight: 8,
  },
  amountInput: {
    flex: 1,
    textAlign: "right",
    fontFamily: MONO,
    fontSize: 22,
    fontWeight: "700",
    color: theme.foreground,
  },
  inputDisabled: {
    opacity: 0.5,
  },
  shortError: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.destructive,
  },
  changeBox: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderRadius: 8,
    backgroundColor: theme.muted,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  changeLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.mutedForeground,
  },
  changeValue: {
    fontFamily: MONO,
    fontSize: 14,
    fontWeight: "900",
    color: theme.foreground,
  },
  notesInput: {
    height: 44,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 10,
    backgroundColor: theme.inputBg,
    paddingHorizontal: 12,
    fontSize: 14,
    color: theme.foreground,
  },
  formErrorBox: {
    borderRadius: 10,
    backgroundColor: theme.destructive,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  formErrorText: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.destructiveForeground,
  },
  stickyBar: {
    borderTopWidth: 1,
    borderTopColor: theme.border,
    backgroundColor: theme.background,
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 8,
  },
  stickySummary: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  stickyMonths: {
    fontSize: 12,
    color: theme.mutedForeground,
  },
  stickyPromo: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.emeraldDark,
  },
  stickySubMath: {
    fontFamily: MONO,
    fontSize: 10,
    color: theme.mutedForeground,
  },
  stickyTotal: {
    fontFamily: MONO,
    fontSize: 16,
    fontWeight: "800",
    color: theme.foreground,
  },
  stickyChange: {
    fontFamily: MONO,
    fontSize: 12,
    fontWeight: "600",
    color: theme.foreground,
  },
  stickyButtons: {
    flexDirection: "row",
    gap: 8,
  },
  resetBtn: {
    width: 48,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.background,
  },
  reviewBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: theme.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  reviewBtnDisabled: {
    opacity: 0.45,
  },
  reviewBtnText: {
    fontSize: 13,
    fontWeight: "800",
    color: theme.primaryForeground,
    letterSpacing: 0.6,
  },
})
