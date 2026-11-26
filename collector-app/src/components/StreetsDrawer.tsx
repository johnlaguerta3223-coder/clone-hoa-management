import React from "react"
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { Feather } from "@expo/vector-icons"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { COLLECTOR_STATUS_STYLE } from "../lib/collector-status"
import { BILLING_MONTHS } from "../lib/payment-months"
import { theme } from "../lib/theme"
import type { StreetSummary, TerminalResidence } from "../lib/types"

export function StreetsDrawer({
  open,
  onClose,
  availableStreets,
  selectedStreet,
  onSelectStreet,
  residencesByStreet,
  selectedResidenceId,
  onSelectResidence,
}: {
  open: boolean
  onClose: () => void
  availableStreets: StreetSummary[]
  selectedStreet: string
  onSelectStreet: (street: string) => void
  residencesByStreet: [string, TerminalResidence[]][]
  selectedResidenceId: string
  onSelectResidence: (id: string) => void
}) {
  const insets = useSafeAreaInsets()

  return (
    <Modal
      visible={open}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View
          style={[
            styles.drawer,
            { paddingTop: Math.max(insets.top, 12), paddingBottom: insets.bottom },
          ]}
        >
          <View style={styles.drawerHeader}>
            <Text style={styles.drawerTitle}>UHVHAI MANAGEMENT SYSTEM</Text>
            <Pressable
              onPress={onClose}
              style={styles.closeBtn}
              accessibilityLabel="Close streets drawer"
            >
              <Feather name="x" size={18} color={theme.foreground} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
          >
            <Text style={styles.sectionLabel}>STREETS</Text>

            <View style={styles.streetList}>
              <Pressable
                onPress={() => onSelectStreet("")}
                style={[
                  styles.streetBtn,
                  selectedStreet === "" && styles.streetBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.streetBtnText,
                    selectedStreet === "" && styles.streetBtnTextActive,
                  ]}
                >
                  All Streets
                </Text>
              </Pressable>

              {availableStreets.map((st) => {
                const active = selectedStreet === st.name
                return (
                  <Pressable
                    key={st.name}
                    onPress={() => onSelectStreet(st.name)}
                    style={[
                      styles.streetBtn,
                      active && styles.streetBtnActive,
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.streetBtnText,
                        active && styles.streetBtnTextActive,
                      ]}
                    >
                      {st.name}
                    </Text>
                  </Pressable>
                )
              })}
            </View>

            <View style={styles.separator} />

            <Text style={styles.sectionLabel}>RESIDENTS SORTED PER STREET</Text>

            <View style={styles.groups}>
              {residencesByStreet.map(([streetName, list]) => (
                <View key={streetName} style={styles.group}>
                  <View style={styles.groupHeader}>
                    <Feather
                      name="map-pin"
                      size={12}
                      color={theme.primaryForeground}
                    />
                    <Text style={styles.groupHeaderText} numberOfLines={1}>
                      {streetName}
                    </Text>
                  </View>

                  <View style={styles.residentList}>
                    {list.map((res) => {
                      const unpaidCount =
                        BILLING_MONTHS.length -
                        res.paid_months.length -
                        res.pending_months.length
                      const isFullyPaid = unpaidCount <= 0
                      const isSelected = selectedResidenceId === res.id
                      const palette = COLLECTOR_STATUS_STYLE[res.status]

                      return (
                        <Pressable
                          key={res.id}
                          disabled={isFullyPaid}
                          onPress={() => onSelectResidence(res.id)}
                          style={[
                            styles.residentRow,
                            isSelected && styles.residentRowSelected,
                            isFullyPaid && styles.residentRowDisabled,
                          ]}
                        >
                          <View style={styles.residentInfo}>
                            <Text style={styles.residentName} numberOfLines={1}>
                              {res.name}
                            </Text>
                            {res.status_is_manual ||
                            res.overdue_months.length > 0 ? (
                              <Text
                                style={styles.residentSub}
                                numberOfLines={1}
                              >
                                {res.status}
                                {res.overdue_months.length > 0
                                  ? ` · ${res.overdue_months.length} overdue`
                                  : ""}
                              </Text>
                            ) : null}
                          </View>

                          <View
                            style={[
                              styles.statusPill,
                              !isFullyPaid && {
                                backgroundColor: palette.bg,
                                borderColor: palette.border,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.statusPillText,
                                !isFullyPaid && { color: palette.text },
                              ]}
                            >
                              {isFullyPaid
                                ? "Paid"
                                : res.overdue_months.length > 0
                                  ? "Overdue"
                                  : `${unpaidCount} unpaid`}
                            </Text>
                          </View>
                        </Pressable>
                      )
                    })}
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>
        </View>

        <Pressable style={styles.backdrop} onPress={onClose} />
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  drawer: {
    width: "85%",
    maxWidth: 360,
    backgroundColor: theme.background,
    height: "100%",
    elevation: 10,
  },
  backdrop: {
    flex: 1,
  },
  drawerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
  },
  drawerTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.foreground,
    letterSpacing: 0.4,
  },
  closeBtn: {
    padding: 4,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: theme.mutedForeground,
    letterSpacing: 0.7,
    marginBottom: 8,
  },
  streetList: {
    gap: 6,
  },
  streetBtn: {
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: theme.background,
  },
  streetBtnActive: {
    backgroundColor: theme.primary,
    borderColor: theme.primary,
  },
  streetBtnText: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.foreground,
  },
  streetBtnTextActive: {
    color: theme.primaryForeground,
  },
  separator: {
    height: 1,
    backgroundColor: theme.border,
    marginVertical: 16,
  },
  groups: {
    gap: 12,
  },
  group: {
    gap: 6,
  },
  groupHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: theme.muted,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  groupHeaderText: {
    fontSize: 11,
    fontWeight: "700",
    color: theme.foreground,
    flex: 1,
  },
  residentList: {
    gap: 6,
    paddingLeft: 4,
  },
  residentRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: theme.background,
  },
  residentRowSelected: {
    borderColor: theme.emerald,
    backgroundColor: theme.emeraldBg,
  },
  residentRowDisabled: {
    opacity: 0.55,
    backgroundColor: theme.mutedLight,
  },
  residentInfo: {
    flex: 1,
    minWidth: 0,
  },
  residentName: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.foreground,
  },
  residentSub: {
    fontSize: 10,
    color: theme.mutedForeground,
    marginTop: 1,
  },
  statusPill: {
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: "600",
    color: theme.foreground,
  },
})
