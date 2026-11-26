import React from "react"
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { Feather } from "@expo/vector-icons"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { formatManilaDate, formatManilaTime } from "../lib/date-format"
import { theme } from "../lib/theme"

export function TerminalHeader({
  systemName,
  collectorName,
  now,
  hasStreetFilter,
  refreshing,
  signingOut,
  onOpenStreets,
  onRefresh,
  onSignOut,
}: {
  systemName: string
  collectorName: string
  now: Date
  hasStreetFilter: boolean
  refreshing: boolean
  signingOut: boolean
  onOpenStreets: () => void
  onRefresh: () => void
  onSignOut: () => void
}) {
  const insets = useSafeAreaInsets()
  const initials = (systemName || "UH").slice(0, 2).toUpperCase()

  return (
    <View style={[styles.header, { paddingTop: Math.max(insets.top, 8) + 6 }]}>
      <View style={styles.topRow}>
        <View style={styles.metaItem}>
          <Feather name="calendar" size={12} color={theme.primaryForeground} />
          <Text style={styles.metaText}>{formatManilaDate(now)}</Text>
        </View>
        <View style={styles.metaItem}>
          <Feather name="clock" size={12} color={theme.primaryForeground} />
          <Text style={styles.metaText}>{formatManilaTime(now)}</Text>
        </View>
      </View>

      <View style={styles.bottomRow}>
        <View style={styles.leftGroup}>
          <Pressable
            onPress={onOpenStreets}
            style={({ pressed }) => [
              styles.iconBtn,
              pressed && styles.iconBtnPressed,
            ]}
            accessibilityLabel="Open streets sidebar"
          >
            <Feather name="menu" size={20} color={theme.primaryForeground} />
            {hasStreetFilter ? <View style={styles.filterDot} /> : null}
          </Pressable>

          <View style={styles.logoCircle}>
            <Text style={styles.logoText}>{initials}</Text>
          </View>

          <View style={styles.titleBlock}>
            <Text style={styles.systemName} numberOfLines={1}>
              {systemName}
            </Text>
            <Text style={styles.collectorName} numberOfLines={1}>
              {collectorName}
            </Text>
          </View>
        </View>

        <View style={styles.rightGroup}>
          <Pressable
            onPress={onRefresh}
            disabled={refreshing}
            style={({ pressed }) => [
              styles.iconBtn,
              pressed && styles.iconBtnPressed,
            ]}
            accessibilityLabel="Refresh data"
          >
            {refreshing ? (
              <ActivityIndicator size="small" color={theme.primaryForeground} />
            ) : (
              <Feather
                name="refresh-cw"
                size={16}
                color={theme.primaryForeground}
              />
            )}
          </Pressable>

          <Pressable
            onPress={onSignOut}
            disabled={signingOut}
            style={({ pressed }) => [
              styles.iconBtn,
              pressed && styles.iconBtnPressed,
            ]}
            accessibilityLabel="Sign out"
          >
            {signingOut ? (
              <ActivityIndicator size="small" color={theme.primaryForeground} />
            ) : (
              <Feather
                name="log-out"
                size={17}
                color={theme.primaryForeground}
              />
            )}
          </Pressable>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: theme.primary,
    paddingHorizontal: 12,
    paddingBottom: 14,
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.14,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  metaText: {
    fontSize: 12,
    color: theme.primaryForeground,
    fontWeight: "500",
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  leftGroup: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minWidth: 0,
  },
  rightGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  iconBtnPressed: {
    backgroundColor: "rgba(30, 39, 35, 0.12)",
  },
  filterDot: {
    position: "absolute",
    top: 5,
    right: 5,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#fcd34d",
    borderWidth: 1.5,
    borderColor: theme.primary,
  },
  logoCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.background,
    borderWidth: 2,
    borderColor: "rgba(30, 39, 35, 0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  logoText: {
    fontSize: 12,
    fontWeight: "900",
    color: theme.primaryForeground,
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
  },
  systemName: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.primaryForeground,
    lineHeight: 17,
  },
  collectorName: {
    fontSize: 12,
    color: theme.primaryForeground,
    opacity: 0.85,
  },
})
