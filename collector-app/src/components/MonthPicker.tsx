import React from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"
import { Feather } from "@expo/vector-icons"
import {
  BILLING_MONTHS,
  BILLING_YEARS,
  MONTH_NAMES,
} from "../lib/payment-months"
import { theme } from "../lib/theme"

export function MonthPicker({
  year,
  onYearChange,
  selected,
  onToggle,
  onSelectMany,
  paidMonths,
  pendingMonths,
  disabled,
}: {
  year: string
  onYearChange: (year: string) => void
  selected: string[]
  onToggle: (month: string) => void
  onSelectMany: (months: string[], select: boolean) => void
  paidMonths: string[]
  pendingMonths: string[]
  disabled?: boolean
}) {
  const paid = new Set(paidMonths)
  const pending = new Set(pendingMonths)
  const selectedSet = new Set(selected)
  const allMonths = BILLING_MONTHS as readonly string[]

  const yearMonths = MONTH_NAMES.map((m) => `${m} ${year}`).filter((label) =>
    allMonths.includes(label)
  )
  const unpaidInYear = yearMonths.filter((m) => !paid.has(m) && !pending.has(m))
  const allUnpaidSelected =
    unpaidInYear.length > 0 && unpaidInYear.every((m) => selectedSet.has(m))

  return (
    <View style={styles.root}>
      <View style={styles.toolbar}>
        <View style={styles.yearTabs}>
          {BILLING_YEARS.map((y) => {
            const active = y === year
            return (
              <Pressable
                key={y}
                disabled={disabled}
                onPress={() => onYearChange(y)}
                style={[
                  styles.yearBtn,
                  active && styles.yearBtnActive,
                  disabled && styles.disabled,
                ]}
              >
                <Text
                  style={[
                    styles.yearBtnText,
                    active && styles.yearBtnTextActive,
                  ]}
                >
                  {y}
                </Text>
              </Pressable>
            )
          })}
        </View>

        <Pressable
          disabled={disabled || unpaidInYear.length === 0}
          onPress={() => onSelectMany(unpaidInYear, !allUnpaidSelected)}
          style={[
            styles.selectAllBtn,
            (disabled || unpaidInYear.length === 0) && styles.disabled,
          ]}
        >
          <Text style={styles.selectAllText}>
            {allUnpaidSelected ? "Clear" : "Select All"}
          </Text>
        </Pressable>
      </View>

      <View style={styles.grid}>
        {yearMonths.map((label) => {
          const isPaid = paid.has(label)
          const isPending = pending.has(label)
          const isSelected = selectedSet.has(label)
          const locked = isPaid || isPending
          const short = label.split(" ")[0].slice(0, 3)

          return (
            <Pressable
              key={label}
              disabled={disabled || locked}
              onPress={() => onToggle(label)}
              style={[
                styles.monthBtn,
                isSelected && styles.monthBtnSelected,
                isPaid && styles.monthBtnPaid,
                isPending && styles.monthBtnPending,
                disabled && !locked && styles.disabled,
              ]}
            >
              <Text
                style={[
                  styles.monthShort,
                  isSelected && styles.monthShortSelected,
                  isPaid && styles.monthShortPaid,
                  isPending && styles.monthShortPending,
                ]}
              >
                {short}
              </Text>

              {isPaid ? (
                <View style={styles.statusRow}>
                  <Feather
                    name="check-circle"
                    size={11}
                    color={theme.emeraldDark}
                  />
                  <Text style={styles.statusPaid}>Paid</Text>
                </View>
              ) : isPending ? (
                <View style={styles.statusRow}>
                  <Feather name="clock" size={11} color={theme.amber} />
                  <Text style={styles.statusPending}>Pending</Text>
                </View>
              ) : isSelected ? (
                <View style={styles.statusRow}>
                  <Feather
                    name="check"
                    size={11}
                    color={theme.primaryForeground}
                  />
                  <Text style={styles.statusSelected}>Selected</Text>
                </View>
              ) : (
                <Text style={styles.statusUnpaid}>Unpaid</Text>
              )}
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    gap: 10,
  },
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  yearTabs: {
    flexDirection: "row",
    backgroundColor: theme.muted,
    borderRadius: 10,
    padding: 3,
    gap: 4,
  },
  yearBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
  },
  yearBtnActive: {
    backgroundColor: theme.primary,
  },
  yearBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: theme.foreground,
  },
  yearBtnTextActive: {
    color: theme.primaryForeground,
    fontWeight: "700",
  },
  selectAllBtn: {
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: theme.background,
  },
  selectAllText: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.foreground,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  monthBtn: {
    width: "31.2%",
    height: 56,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.background,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  monthBtnSelected: {
    backgroundColor: theme.primary,
    borderColor: theme.primary,
  },
  monthBtnPaid: {
    backgroundColor: theme.muted,
    borderColor: theme.border,
    opacity: 0.75,
  },
  monthBtnPending: {
    backgroundColor: theme.amberBg,
    borderColor: theme.amberBorder,
  },
  monthShort: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.foreground,
  },
  monthShortSelected: {
    color: theme.primaryForeground,
  },
  monthShortPaid: {
    color: theme.emeraldDark,
  },
  monthShortPending: {
    color: theme.amber,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  statusPaid: {
    fontSize: 10,
    fontWeight: "600",
    color: theme.emeraldDark,
  },
  statusPending: {
    fontSize: 10,
    fontWeight: "600",
    color: theme.amber,
  },
  statusSelected: {
    fontSize: 10,
    fontWeight: "600",
    color: theme.primaryForeground,
  },
  statusUnpaid: {
    fontSize: 10,
    color: theme.mutedForeground,
  },
  disabled: {
    opacity: 0.45,
  },
})
