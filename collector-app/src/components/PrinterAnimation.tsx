import React, { useEffect, useRef, useState } from "react"
import { Animated, Easing, StyleSheet, Text, View } from "react-native"
import { Feather } from "@expo/vector-icons"
import { theme } from "../lib/theme"
import type { SystemSettings, TerminalReceiptData } from "../lib/types"
import { TerminalReceipt } from "./TerminalReceipt"

const PRINT_DURATION_MS = 2200

export function PrinterAnimation({
  data,
  settings,
  onPrinted,
}: {
  data: TerminalReceiptData
  settings?: SystemSettings
  onPrinted?: () => void
}) {
  const [printed, setPrinted] = useState(false)
  const slideAnim = useRef(new Animated.Value(-260)).current
  const opacityAnim = useRef(new Animated.Value(0.35)).current

  useEffect(() => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: PRINT_DURATION_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start()

    const timer = setTimeout(() => {
      setPrinted(true)
      onPrinted?.()
    }, PRINT_DURATION_MS)

    return () => clearTimeout(timer)
  }, [onPrinted, opacityAnim, slideAnim])

  const printerLabel =
    settings?.printer_type === "escpos_bluetooth"
      ? "BT Printer"
      : settings?.printer_type === "escpos_usb"
        ? "USB Printer"
        : settings?.printer_type === "escpos_network"
          ? "Network Printer"
          : "Thermal Printer"

  return (
    <View style={styles.root}>
      {/* Printer machine casing */}
      <View style={styles.casing}>
        <View style={styles.casingTop}>
          <View style={styles.printerLabelRow}>
            <Feather name="printer" size={16} color="#34d399" />
            <Text style={styles.printerTitle}>{printerLabel}</Text>
            <Text style={styles.paperWidth}>
              ({settings?.printer_paper_width || "58mm"})
            </Text>
          </View>
          <View
            style={[
              styles.led,
              { backgroundColor: printed ? "#34d399" : "#fbbf24" },
            ]}
          />
        </View>
        <View style={styles.slot} />
      </View>

      {/* Receipt feeding out */}
      <View style={styles.receiptMask}>
        <Animated.View
          style={{
            transform: [{ translateY: slideAnim }],
            opacity: opacityAnim,
          }}
        >
          <TerminalReceipt data={data} settings={settings} />
        </Animated.View>
      </View>

      <View style={styles.statusRow}>
        {printed ? (
          <>
            <Feather name="check-circle" size={16} color={theme.emerald} />
            <Text style={styles.statusText}>Receipt feed completed</Text>
          </>
        ) : (
          <>
            <Feather name="printer" size={16} color={theme.emeraldDark} />
            <Text style={styles.statusText}>Printing receipt…</Text>
          </>
        )}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    width: "100%",
    alignItems: "center",
  },
  casing: {
    width: "100%",
    maxWidth: 340,
    borderRadius: 16,
    backgroundColor: "#171717",
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 16,
    borderWidth: 1,
    borderColor: "#404040",
    zIndex: 2,
    elevation: 6,
  },
  casingTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  printerLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  printerTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#d4d4d4",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  paperWidth: {
    fontSize: 10,
    color: "#a3a3a3",
  },
  led: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  slot: {
    marginTop: 14,
    height: 10,
    borderRadius: 999,
    backgroundColor: "#000000",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  receiptMask: {
    width: "92%",
    maxWidth: 310,
    marginTop: -10,
    overflow: "hidden",
    elevation: 3,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  statusRow: {
    marginTop: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.mutedForeground,
  },
})
