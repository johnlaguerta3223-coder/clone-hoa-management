import "server-only"

import {
  applicationDefault,
  cert,
  getApp,
  getApps,
  initializeApp,
} from "firebase-admin/app"
import { getAuth } from "firebase-admin/auth"
import { getDatabase } from "firebase-admin/database"

function environmentValue(name: string) {
  const value = process.env[name]?.trim()

  if (!value) return undefined

  const hasMatchingQuotes =
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))

  return hasMatchingQuotes ? value.slice(1, -1) : value
}

function adminPrivateKey() {
  return environmentValue("FIREBASE_ADMIN_PRIVATE_KEY")
    ?.replaceAll("\\\\n", "\n")
    .replaceAll("\\n", "\n")
}

function getAdminApp() {
  if (getApps().length > 0) {
    return getApp()
  }

  const projectId =
    environmentValue("FIREBASE_ADMIN_PROJECT_ID") ||
    environmentValue("NEXT_PUBLIC_FIREBASE_PROJECT_ID")
  const databaseURL =
    environmentValue("FIREBASE_ADMIN_DATABASE_URL") ||
    environmentValue("NEXT_PUBLIC_FIREBASE_DATABASE_URL")
  const clientEmail = environmentValue("FIREBASE_ADMIN_CLIENT_EMAIL")
  const privateKey = adminPrivateKey()
  const hasExplicitCredential = Boolean(clientEmail && privateKey)

  if (!projectId) {
    throw new Error(
      "Missing FIREBASE_ADMIN_PROJECT_ID (or NEXT_PUBLIC_FIREBASE_PROJECT_ID)"
    )
  }

  if (!databaseURL) {
    throw new Error(
      "Missing FIREBASE_ADMIN_DATABASE_URL (or NEXT_PUBLIC_FIREBASE_DATABASE_URL)"
    )
  }

  if (Boolean(clientEmail) !== Boolean(privateKey)) {
    throw new Error(
      "FIREBASE_ADMIN_CLIENT_EMAIL and FIREBASE_ADMIN_PRIVATE_KEY must be configured together"
    )
  }

  return initializeApp({
    credential: hasExplicitCredential
      ? cert({
          projectId,
          clientEmail: clientEmail!,
          privateKey: privateKey!,
        })
      : applicationDefault(),
    projectId,
    databaseURL,
  })
}

export function getAdminAuth() {
  return getAuth(getAdminApp())
}

export function getAdminDatabase() {
  return getDatabase(getAdminApp())
}
