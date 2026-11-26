import React, { useEffect, useState } from "react"
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native"
import { Feather } from "@expo/vector-icons"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { theme } from "../lib/theme"
import type { TerminalBootstrapData } from "../lib/types"
import {
  getApiBaseUrl,
  setApiBaseUrl,
  signInCollector,
} from "../services/api"

export function LoginScreen({
  onSignedIn,
}: {
  onSignedIn: (data: TerminalBootstrapData) => void
}) {
  const insets = useSafeAreaInsets()
  const [identifier, setIdentifier] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [serverUrl, setServerUrl] = useState("")
  const [showServerConfig, setShowServerConfig] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    getApiBaseUrl().then(setServerUrl).catch(() => {})
  }, [])

  async function handleLogin() {
    if (submitting) return
    if (!identifier.trim()) {
      setError("Enter your email or username.")
      return
    }
    if (!password) {
      setError("Enter your password.")
      return
    }

    setSubmitting(true)
    setError("")
    try {
      if (serverUrl.trim()) {
        await setApiBaseUrl(serverUrl)
      }
      const bootstrap = await signInCollector(identifier, password)
      onSignedIn(bootstrap)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to sign in. Please try again."
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.container,
          {
            paddingTop: Math.max(insets.top, 24) + 16,
            paddingBottom: Math.max(insets.bottom, 24),
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brandBlock}>
          <View style={styles.logoBadge}>
            <Feather name="printer" size={28} color={theme.primaryForeground} />
          </View>
          <Text style={styles.brandTitle}>UHVHAI</Text>
          <Text style={styles.brandSub}>COLLECTOR TERMINAL</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.eyebrow}>WELCOME BACK</Text>
          <Text style={styles.heading}>Hello again!</Text>
          <Text style={styles.subheading}>
            Sign in with your collector account to continue.
          </Text>

          <View style={styles.field}>
            <View style={styles.labelRow}>
              <Feather name="user" size={14} color={theme.foreground} />
              <Text style={styles.label}>Email / Username</Text>
            </View>
            <TextInput
              value={identifier}
              onChangeText={(val) => {
                setIdentifier(val)
                setError("")
              }}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              placeholder="account@gmail.com or username"
              placeholderTextColor={theme.mutedForeground}
              editable={!submitting}
              style={styles.input}
            />
          </View>

          <View style={styles.field}>
            <View style={styles.labelRow}>
              <Feather name="lock" size={14} color={theme.foreground} />
              <Text style={styles.label}>Password</Text>
            </View>
            <View style={styles.passwordWrap}>
              <TextInput
                value={password}
                onChangeText={(val) => {
                  setPassword(val)
                  setError("")
                }}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                placeholder="Password"
                placeholderTextColor={theme.mutedForeground}
                editable={!submitting}
                style={styles.passwordInput}
                onSubmitEditing={handleLogin}
              />
              <Pressable
                onPress={() => setShowPassword((v) => !v)}
                style={styles.eyeBtn}
              >
                <Feather
                  name={showPassword ? "eye-off" : "eye"}
                  size={16}
                  color={theme.mutedForeground}
                />
              </Pressable>
            </View>
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <Pressable
            onPress={handleLogin}
            disabled={submitting}
            style={[styles.loginBtn, submitting && styles.disabled]}
          >
            {submitting ? (
              <>
                <Text style={styles.loginBtnText}>Signing in...</Text>
                <ActivityIndicator
                  size="small"
                  color={theme.primaryForeground}
                />
              </>
            ) : (
              <>
                <Text style={styles.loginBtnText}>Login</Text>
                <Feather
                  name="log-in"
                  size={16}
                  color={theme.primaryForeground}
                />
              </>
            )}
          </Pressable>

          <Pressable
            onPress={() => setShowServerConfig((v) => !v)}
            style={styles.serverToggle}
          >
            <Feather name="settings" size={13} color={theme.mutedForeground} />
            <Text style={styles.serverToggleText}>
              {showServerConfig ? "Hide Server URL" : "Configure Server URL"}
            </Text>
          </Pressable>

          {showServerConfig ? (
            <View style={styles.field}>
              <Text style={styles.label}>HOA Backend Server URL</Text>
              <TextInput
                value={serverUrl}
                onChangeText={setServerUrl}
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="http://192.168.1.10:3000"
                placeholderTextColor={theme.mutedForeground}
                style={styles.input}
              />
            </View>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.background,
  },
  container: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    gap: 20,
  },
  brandBlock: {
    alignItems: "center",
    gap: 6,
  },
  logoBadge: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: theme.primary,
    alignItems: "center",
    justifyContent: "center",
    elevation: 3,
  },
  brandTitle: {
    fontSize: 28,
    fontWeight: "900",
    letterSpacing: 3,
    color: theme.foreground,
  },
  brandSub: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 2,
    color: theme.mutedForeground,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.card,
    padding: 20,
    gap: 14,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
    color: theme.emeraldDark,
  },
  heading: {
    fontSize: 22,
    fontWeight: "800",
    color: theme.foreground,
    marginTop: -6,
  },
  subheading: {
    fontSize: 13,
    color: theme.mutedForeground,
    marginTop: -8,
    marginBottom: 4,
  },
  field: {
    gap: 6,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: theme.foreground,
  },
  input: {
    height: 46,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 10,
    backgroundColor: theme.inputBg,
    paddingHorizontal: 12,
    fontSize: 14,
    color: theme.foreground,
  },
  passwordWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 10,
    backgroundColor: theme.inputBg,
    height: 46,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 12,
    fontSize: 14,
    color: theme.foreground,
  },
  eyeBtn: {
    paddingHorizontal: 12,
    height: "100%",
    justifyContent: "center",
  },
  errorBox: {
    borderRadius: 10,
    backgroundColor: theme.destructiveBg,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  errorText: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.destructive,
  },
  loginBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: theme.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 4,
  },
  loginBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.primaryForeground,
  },
  disabled: {
    opacity: 0.6,
  },
  serverToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingTop: 6,
  },
  serverToggleText: {
    fontSize: 12,
    color: theme.mutedForeground,
  },
})
