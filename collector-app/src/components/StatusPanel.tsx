import React, { useState } from "react"
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native"
import { Feather } from "@expo/vector-icons"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import {
  COLLECTOR_STATUSES,
  collectorStatusDescription,
  type CollectorStatus,
} from "../lib/collector-status"
import { formatFullDate } from "../lib/date-format"
import { theme } from "../lib/theme"
import type { TerminalResidence } from "../lib/types"
import { updateCollectorStatus } from "../services/api"
import { CollectorStatusBadge } from "./CollectorStatusBadge"

export function StatusPanel({
  residence,
  currentMonth,
  onUpdated,
}: {
  residence: TerminalResidence
  currentMonth: string
  onUpdated: () => Promise<void> | void
}) {
  const insets = useSafeAreaInsets()
  const [status, setStatus] = useState<CollectorStatus>(residence.status)
  const [notes, setNotes] = useState("")
  const [pickerOpen, setPickerOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [saved, setSaved] = useState(false)

  const last = residence.collector_status

  async function handleSave() {
    if (saving) return
    setSaving(true)
    setError("")
    setSaved(false)
    try {
      await updateCollectorStatus({
        residence_id: residence.id,
        status,
        notes,
      })
      setSaved(true)
      setNotes("")
      await onUpdated()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update status.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <View style={styles.titleRow}>
            <Feather name="clipboard" size={14} color={theme.foreground} />
            <Text style={styles.title}>Residence Status</Text>
          </View>
          <Text style={styles.subtitle}>
            {currentMonth}
            {residence.status_is_manual ? "" : " · auto"}
          </Text>
        </View>
        <CollectorStatusBadge status={residence.status} />
      </View>

      {last ? (
        <View style={styles.lastBox}>
          <Text style={styles.lastTitle}>
            Last update: {last.status}
            {last.month && last.month !== currentMonth ? ` (${last.month})` : ""}
          </Text>
          {last.notes ? (
            <Text style={styles.lastNotes}>“{last.notes}”</Text>
          ) : null}
          <Text style={styles.lastMeta}>
            {last.updated_by_name}
            {last.updated_at ? ` · ${formatFullDate(last.updated_at, true)}` : ""}
          </Text>
        </View>
      ) : null}

      <View style={styles.field}>
        <Text style={styles.label}>Set status</Text>
        <Pressable
          onPress={() => setPickerOpen(true)}
          style={styles.selectTrigger}
        >
          <Text style={styles.selectTriggerText}>{status}</Text>
          <Feather
            name="chevron-down"
            size={16}
            color={theme.mutedForeground}
          />
        </Pressable>
        <Text style={styles.helperText}>
          {collectorStatusDescription(status)}
        </Text>
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Residence notes (optional)</Text>
        <TextInput
          value={notes}
          onChangeText={(val) => {
            setNotes(val)
            setSaved(false)
          }}
          maxLength={300}
          multiline
          numberOfLines={2}
          placeholder="e.g. Will pay on the 30th, come back after 5 PM"
          placeholderTextColor={theme.mutedForeground}
          style={styles.textarea}
        />
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      {saved ? (
        <View style={styles.savedRow}>
          <Feather name="check-circle" size={14} color={theme.emeraldDark} />
          <Text style={styles.savedText}>Status sent to Admin and Root.</Text>
        </View>
      ) : null}

      <Pressable
        onPress={handleSave}
        disabled={saving}
        style={({ pressed }) => [
          styles.saveBtn,
          pressed && styles.saveBtnPressed,
          saving && styles.saveBtnDisabled,
        ]}
      >
        {saving ? (
          <ActivityIndicator size="small" color={theme.foreground} />
        ) : (
          <Feather name="send" size={14} color={theme.foreground} />
        )}
        <Text style={styles.saveBtnText}>SAVE STATUS</Text>
      </Pressable>

      <Modal
        visible={pickerOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setPickerOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalSheet,
              { paddingBottom: Math.max(insets.bottom, 16) },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Status</Text>
              <Pressable onPress={() => setPickerOpen(false)}>
                <Feather name="x" size={20} color={theme.foreground} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.statusList}>
              {COLLECTOR_STATUSES.map((item) => {
                const active = item.value === status
                return (
                  <Pressable
                    key={item.value}
                    onPress={() => {
                      setStatus(item.value)
                      setSaved(false)
                      setPickerOpen(false)
                    }}
                    style={[
                      styles.statusOption,
                      active && styles.statusOptionActive,
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.statusOptionTitle}>{item.value}</Text>
                      <Text style={styles.statusOptionDesc}>
                        {item.description}
                      </Text>
                    </View>
                    {active ? (
                      <Feather
                        name="check"
                        size={16}
                        color={theme.emeraldDark}
                      />
                    ) : null}
                  </Pressable>
                )
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.mutedLight,
    padding: 14,
    gap: 12,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  headerLeft: {
    flex: 1,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  title: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.foreground,
  },
  subtitle: {
    fontSize: 11,
    color: theme.mutedForeground,
    marginTop: 2,
  },
  lastBox: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.background,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  lastTitle: {
    fontSize: 11,
    fontWeight: "600",
    color: theme.foreground,
  },
  lastNotes: {
    fontSize: 11,
    color: theme.mutedForeground,
    marginTop: 2,
  },
  lastMeta: {
    fontSize: 10,
    color: theme.mutedForeground,
    marginTop: 2,
    opacity: 0.75,
  },
  field: {
    gap: 5,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.foreground,
  },
  selectTrigger: {
    height: 44,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 8,
    backgroundColor: theme.background,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  selectTriggerText: {
    fontSize: 14,
    color: theme.foreground,
    fontWeight: "500",
  },
  helperText: {
    fontSize: 11,
    color: theme.mutedForeground,
  },
  textarea: {
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 8,
    backgroundColor: theme.background,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    color: theme.foreground,
    minHeight: 56,
    textAlignVertical: "top",
  },
  errorText: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.destructive,
  },
  savedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  savedText: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.emeraldDark,
  },
  saveBtn: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.background,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  saveBtnPressed: {
    backgroundColor: theme.muted,
  },
  saveBtnDisabled: {
    opacity: 0.6,
  },
  saveBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.foreground,
    letterSpacing: 0.5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: theme.background,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    maxHeight: "75%",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
  },
  modalTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: theme.foreground,
  },
  statusList: {
    padding: 14,
    gap: 8,
  },
  statusOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.border,
  },
  statusOptionActive: {
    borderColor: theme.emerald,
    backgroundColor: theme.emeraldBg,
  },
  statusOptionTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: theme.foreground,
  },
  statusOptionDesc: {
    fontSize: 11,
    color: theme.mutedForeground,
    marginTop: 2,
  },
})
