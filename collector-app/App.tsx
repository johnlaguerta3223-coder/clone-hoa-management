import React, { useEffect, useRef, useState } from "react"
import { ActivityIndicator, StyleSheet, Text, View } from "react-native"
import { StatusBar } from "expo-status-bar"
import { onAuthStateChanged } from "firebase/auth"
import { SafeAreaProvider } from "react-native-safe-area-context"
import { auth } from "./src/lib/firebase"
import { theme } from "./src/lib/theme"
import type { TerminalBootstrapData } from "./src/lib/types"
import { LoginScreen } from "./src/screens/LoginScreen"
import { TerminalScreen } from "./src/screens/TerminalScreen"
import { fetchTerminalData, signOutCollector } from "./src/services/api"

export default function App() {
  const [bootstrapping, setBootstrapping] = useState(true)
  const [terminalData, setTerminalData] =
    useState<TerminalBootstrapData | null>(null)
  const initialRestoreDone = useRef(false)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      // Only auto-restore an already persisted session once on app launch.
      // Interactive sign-ins are handled directly by LoginScreen -> signInCollector().
      if (initialRestoreDone.current) {
        if (!user) {
          setTerminalData(null)
        }
        return
      }
      initialRestoreDone.current = true

      if (!user) {
        setTerminalData(null)
        setBootstrapping(false)
        return
      }

      try {
        const token = await user.getIdToken(true)
        const data = await fetchTerminalData(token)
        setTerminalData(data)
      } catch {
        await signOutCollector().catch(() => {})
        setTerminalData(null)
      } finally {
        setBootstrapping(false)
      }
    })

    return unsubscribe
  }, [])

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {bootstrapping ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={theme.emeraldDark} />
          <Text style={styles.loadingText}>Loading Collector Terminal…</Text>
        </View>
      ) : terminalData ? (
        <TerminalScreen
          initialData={terminalData}
          onSignedOut={() => setTerminalData(null)}
        />
      ) : (
        <LoginScreen onSignedIn={(data) => setTerminalData(data)} />
      )}
    </SafeAreaProvider>
  )
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.background,
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: "600",
    color: theme.mutedForeground,
  },
})
