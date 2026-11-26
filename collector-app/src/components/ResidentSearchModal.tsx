import React, { useMemo, useState } from "react"
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native"
import { Feather } from "@expo/vector-icons"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { theme } from "../lib/theme"
import type { ResidenceOption } from "../lib/types"

export function ResidentSearchModal({
  value,
  options,
  placeholder,
  onSelect,
}: {
  value: string
  options: ResidenceOption[]
  placeholder: string
  onSelect: (id: string) => void
}) {
  const insets = useSafeAreaInsets()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")

  const selectedOption = useMemo(
    () => options.find((o) => o.value === value) ?? null,
    [options, value]
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return options
    return options.filter((o) => o.label.toLowerCase().includes(q))
  }, [options, query])

  return (
    <>
      <Pressable
        onPress={() => {
          setQuery("")
          setOpen(true)
        }}
        style={styles.trigger}
      >
        <Text
          numberOfLines={1}
          style={[
            styles.triggerText,
            !selectedOption && styles.triggerPlaceholder,
          ]}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </Text>
        <Feather
          name="chevron-down"
          size={18}
          color={theme.mutedForeground}
        />
      </Pressable>

      <Modal
        visible={open}
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <View
          style={[
            styles.modalRoot,
            { paddingTop: Math.max(insets.top, 12), paddingBottom: insets.bottom },
          ]}
        >
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Resident</Text>
            <Pressable
              onPress={() => setOpen(false)}
              style={styles.closeBtn}
            >
              <Feather name="x" size={20} color={theme.foreground} />
            </Pressable>
          </View>

          <View style={styles.searchWrap}>
            <Feather
              name="search"
              size={16}
              color={theme.mutedForeground}
            />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search residents…"
              placeholderTextColor={theme.mutedForeground}
              autoFocus
              style={styles.searchInput}
            />
            {query ? (
              <Pressable onPress={() => setQuery("")}>
                <Feather name="x-circle" size={16} color={theme.mutedForeground} />
              </Pressable>
            ) : null}
          </View>

          <FlatList
            data={filtered}
            keyExtractor={(item) => item.value}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <Text style={styles.emptyText}>No matching residents found.</Text>
            }
            renderItem={({ item }) => {
              const isSelected = item.value === value
              return (
                <Pressable
                  disabled={item.disabled}
                  onPress={() => {
                    onSelect(item.value)
                    setOpen(false)
                  }}
                  style={[
                    styles.optionRow,
                    isSelected && styles.optionRowSelected,
                    item.disabled && styles.optionRowDisabled,
                  ]}
                >
                  <Text
                    style={[
                      styles.optionText,
                      isSelected && styles.optionTextSelected,
                    ]}
                  >
                    {item.label}
                  </Text>
                  {isSelected ? (
                    <Feather name="check" size={16} color={theme.emeraldDark} />
                  ) : null}
                </Pressable>
              )
            }}
          />
        </View>
      </Modal>
    </>
  )
}

const styles = StyleSheet.create({
  trigger: {
    height: 48,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 10,
    backgroundColor: theme.background,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  triggerText: {
    flex: 1,
    fontSize: 14,
    color: theme.foreground,
    fontWeight: "500",
  },
  triggerPlaceholder: {
    color: theme.mutedForeground,
    fontWeight: "400",
  },
  modalRoot: {
    flex: 1,
    backgroundColor: theme.background,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.foreground,
  },
  closeBtn: {
    padding: 4,
  },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    margin: 14,
    paddingHorizontal: 12,
    height: 44,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 10,
    backgroundColor: theme.inputBg,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: theme.foreground,
  },
  listContent: {
    paddingHorizontal: 14,
    paddingBottom: 24,
    gap: 6,
  },
  emptyText: {
    textAlign: "center",
    color: theme.mutedForeground,
    fontSize: 13,
    marginTop: 28,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.background,
  },
  optionRowSelected: {
    borderColor: theme.emerald,
    backgroundColor: theme.emeraldBg,
  },
  optionRowDisabled: {
    opacity: 0.45,
    backgroundColor: theme.mutedLight,
  },
  optionText: {
    flex: 1,
    fontSize: 13,
    color: theme.foreground,
    fontWeight: "500",
  },
  optionTextSelected: {
    fontWeight: "700",
    color: theme.emeraldDark,
  },
})
