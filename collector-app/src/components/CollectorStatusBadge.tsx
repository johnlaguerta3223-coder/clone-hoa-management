import React from "react"
import { StyleSheet, Text, View, type ViewStyle } from "react-native"
import {
  COLLECTOR_STATUS_STYLE,
  type CollectorStatus,
} from "../lib/collector-status"

export function CollectorStatusBadge({
  status,
  style,
}: {
  status: CollectorStatus
  style?: ViewStyle
}) {
  const palette = COLLECTOR_STATUS_STYLE[status]
  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: palette.bg, borderColor: palette.border },
        style,
      ]}
    >
      <Text style={[styles.text, { color: palette.text }]} numberOfLines={1}>
        {status}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  badge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignSelf: "flex-start",
  },
  text: {
    fontSize: 11,
    fontWeight: "600",
  },
})
