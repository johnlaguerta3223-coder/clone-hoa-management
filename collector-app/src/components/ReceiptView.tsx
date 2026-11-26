import React from "react"
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { Feather } from "@expo/vector-icons"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { theme } from "../lib/theme"
import type { SystemSettings, TerminalReceiptData } from "../lib/types"
import { PrinterAnimation } from "./PrinterAnimation"

export function ReceiptView({
  receipt,
  systemSettings,
  printMethodUsed,
  onPrinted,
  onDirectPrint,
  onNewTransaction,
}: {
  receipt: TerminalReceiptData
  systemSettings?: SystemSettings
  printMethodUsed: string
  onPrinted: () => void
  onDirectPrint: () => void
  onNewTransaction: () => void
}) {
  const insets = useSafeAreaInsets()

  return (
    <View style={[styles.root, { paddingTop: Math.max(insets.top, 12) }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <PrinterAnimation
          key={receipt.reference_no}
          data={receipt}
          settings={systemSettings}
          onPrinted={onPrinted}
        />
      </ScrollView>

      <View
        style={[
          styles.footer,
          { paddingBottom: Math.max(insets.bottom, 12) },
        ]}
      >
        {printMethodUsed ? (
          <Text style={styles.printerMeta}>
            Printer: <Text style={styles.printerMethod}>{printMethodUsed}</Text>
          </Text>
        ) : null}

        <View style={styles.actions}>
          <Pressable
            onPress={onDirectPrint}
            style={({ pressed }) => [
              styles.primaryBtn,
              pressed && styles.pressed,
            ]}
          >
            <Feather
              name="printer"
              size={16}
              color={theme.primaryForeground}
            />
            <Text style={styles.primaryBtnText}>Print IposPrinter</Text>
          </Pressable>

          <Pressable
            onPress={onNewTransaction}
            style={({ pressed }) => [
              styles.secondaryBtn,
              pressed && styles.pressed,
            ]}
          >
            <Feather name="credit-card" size={16} color={theme.foreground} />
            <Text style={styles.secondaryBtnText}>New Transaction</Text>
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
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 120,
    flexGrow: 1,
    justifyContent: "center",
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: theme.border,
    backgroundColor: theme.background,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  printerMeta: {
    textAlign: "center",
    fontSize: 11,
    color: theme.mutedForeground,
    marginBottom: 8,
  },
  printerMethod: {
    fontWeight: "700",
    color: theme.foreground,
  },
  actions: {
    flexDirection: "row",
    gap: 8,
  },
  primaryBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: theme.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    elevation: 2,
  },
  primaryBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.primaryForeground,
  },
  secondaryBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: theme.muted,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  secondaryBtnText: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.foreground,
  },
  pressed: {
    opacity: 0.8,
  },
})
