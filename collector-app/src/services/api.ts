import AsyncStorage from "@react-native-async-storage/async-storage"
import { signInWithEmailAndPassword, signOut } from "firebase/auth"
import type { CollectorStatus, CollectorStatusRecord } from "../lib/collector-status"
import { auth } from "../lib/firebase"
import type {
  TerminalBootstrapData,
  TerminalReceiptData,
} from "../lib/types"

const API_URL_STORAGE_KEY = "uhvhai_collector_api_base_url"
const DEFAULT_API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_BASE_URL || "https://uhvhai-management.vercel.app"
).replace(/\/+$/, "")

export async function getApiBaseUrl(): Promise<string> {
  const saved = await AsyncStorage.getItem(API_URL_STORAGE_KEY)
  return (saved?.trim() || DEFAULT_API_BASE_URL).replace(/\/+$/, "")
}

export async function setApiBaseUrl(url: string): Promise<string> {
  const normalized = url.trim().replace(/\/+$/, "")
  if (!normalized) {
    await AsyncStorage.removeItem(API_URL_STORAGE_KEY)
    return DEFAULT_API_BASE_URL
  }
  await AsyncStorage.setItem(API_URL_STORAGE_KEY, normalized)
  return normalized
}

async function requestJson<T>(
  path: string,
  options: RequestInit = {},
  fallbackError = "Request failed.",
  requireAuth = true,
  overrideToken?: string
): Promise<T> {
  const baseUrl = await getApiBaseUrl()
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  }

  if (requireAuth) {
    let token = overrideToken
    if (!token) {
      const user = auth.currentUser
      if (!user) {
        throw new Error("Your session has expired. Please sign in again.")
      }
      token = await user.getIdToken()
    }
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers,
  })

  const payload = (await response.json().catch(() => null)) as
    | (T & { error?: string })
    | null

  if (!response.ok) {
    throw new Error(
      payload?.error || `${fallbackError} (HTTP ${response.status})`
    )
  }

  return payload as T
}

export async function signInCollector(
  identifier: string,
  password: string
): Promise<TerminalBootstrapData> {
  let email = identifier.trim()
  try {
    if (!email.includes("@")) {
      const resolved = await requestJson<{ email: string }>(
        "/api/auth/resolve-username",
        {
          method: "POST",
          body: JSON.stringify({ username: email }),
        },
        "Unable to find that username.",
        false
      )
      email = resolved.email
    }

    const credential = await signInWithEmailAndPassword(auth, email, password)
    await credential.user.reload()

    if (!credential.user.emailVerified) {
      throw new Error("Please verify your email address before signing in.")
    }

    // Pass the fresh ID token directly so it cannot race with auth listeners
    const idToken = await credential.user.getIdToken(true)
    const bootstrap = await fetchTerminalData(idToken)
    return bootstrap
  } catch (error) {
    if (auth.currentUser) {
      await signOut(auth).catch(() => undefined)
    }
    throw error
  }
}

export async function signOutCollector(): Promise<void> {
  await signOut(auth)
}

export async function fetchTerminalData(
  overrideToken?: string
): Promise<TerminalBootstrapData> {
  return requestJson<TerminalBootstrapData>(
    "/api/terminal/data",
    { method: "GET" },
    "Unable to load collector terminal data.",
    true,
    overrideToken
  )
}

export async function submitTerminalPayment(payload: {
  residence_id: string
  months: string[]
  amount: number
  amount_received: number
  notes: string
}): Promise<{
  success: boolean
  receipt: Omit<TerminalReceiptData, "residence">
}> {
  return requestJson<{
    success: boolean
    receipt: Omit<TerminalReceiptData, "residence">
  }>(
    "/api/terminal/payment",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to record payment."
  )
}

export async function updateCollectorStatus(payload: {
  residence_id: string
  status: CollectorStatus
  notes: string
}): Promise<{ success: boolean; collector_status: CollectorStatusRecord }> {
  return requestJson<{
    success: boolean
    collector_status: CollectorStatusRecord
  }>(
    "/api/terminal/status",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to update status."
  )
}
