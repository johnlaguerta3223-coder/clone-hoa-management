import "server-only"
import { readFile } from "node:fs/promises"
import { randomUUID, sign } from "node:crypto"

export class GoogleDriveError extends Error {}

async function accessToken() {
  const clientId = process.env.GOOGLE_DRIVE_OAUTH_CLIENT_ID?.trim()
  const clientSecret = process.env.GOOGLE_DRIVE_OAUTH_CLIENT_SECRET?.trim()
  const refreshToken = process.env.GOOGLE_DRIVE_OAUTH_REFRESH_TOKEN?.trim()
  if (clientId || clientSecret || refreshToken) {
    if (!clientId || !clientSecret || !refreshToken)
      throw new GoogleDriveError(
        "Configure all three Google Drive OAuth values: client ID, client secret, and refresh token."
      )
    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      body: new URLSearchParams({
        grant_type: "refresh_token",
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(30000),
    })
    const result = await response.json()
    if (
      !response.ok ||
      typeof result.access_token !== "string" ||
      !result.access_token
    )
      throw new GoogleDriveError(
        result.error === "invalid_grant"
          ? "Google Drive authorization expired or was revoked. Reauthorize the storage account and update its refresh token."
          : "Google Drive OAuth authentication failed. Check the configured client ID, client secret, and refresh token."
      )
    return result.access_token as string
  }
  const email = process.env.GOOGLE_DRIVE_CLIENT_EMAIL?.trim()
  const key = process.env.GOOGLE_DRIVE_PRIVATE_KEY?.trim()
  if (Boolean(email) !== Boolean(key))
    throw new GoogleDriveError(
      "Configure both Google Drive client email and private key."
    )
  const path = process.env.GOOGLE_APPLICATION_CREDENTIALS
  if (!email && !path)
    throw new GoogleDriveError("Google Drive credentials are not configured.")
  const credentials =
    email && key
      ? { client_email: email, private_key: key.replaceAll("\\n", "\n") }
      : JSON.parse(await readFile(path!, "utf8"))
  const now = Math.floor(Date.now() / 1000)
  const encode = (value: unknown) =>
    Buffer.from(JSON.stringify(value)).toString("base64url")
  const payload = `${encode({ alg: "RS256", typ: "JWT" })}.${encode({
    iss: credentials.client_email,
    scope: "https://www.googleapis.com/auth/drive.file",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  })}`
  const assertion = `${payload}.${sign("RSA-SHA256", Buffer.from(payload), credentials.private_key).toString("base64url")}`
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
    signal: AbortSignal.timeout(30000),
  })
  const result = await response.json()
  if (!response.ok || !result.access_token)
    throw new GoogleDriveError(
      "Google Drive authentication failed. Check the configured service account credentials."
    )
  return result.access_token as string
}

export async function driveRequest(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers)
  headers.set("Authorization", `Bearer ${await accessToken()}`)
  const response = await fetch(`https://www.googleapis.com/${path}`, {
    ...init,
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(60000),
  })
  if (!response.ok) {
    const details = await response.json().catch(() => null)
    const reason = details?.error?.errors?.[0]?.reason
    if (reason === "notFound")
      throw new GoogleDriveError(
        "The Google Drive folder or picture is unavailable. Check the folder ID and the configured Drive account's access. For OAuth drive.file access, use a folder created or selected through the same OAuth app."
      )
    if (reason === "accessNotConfigured")
      throw new GoogleDriveError(
        "Enable Google Drive API in the configured Drive credentials' Google Cloud project."
      )
    if (reason === "storageQuotaExceeded")
      throw new GoogleDriveError(
        process.env.GOOGLE_DRIVE_OAUTH_REFRESH_TOKEN?.trim()
          ? "The connected Google Drive account has no available storage. Free up space or connect an account with available storage."
          : "Service accounts cannot upload into personal My Drive. Configure Google Drive OAuth for a personal account, or use a Shared Drive folder with available storage. See docs/report-pictures.md."
      )
    throw new GoogleDriveError(
      `Google Drive request failed (${response.status}${typeof reason === "string" ? `: ${reason}` : ""}). Check the Drive API and shared folder permissions.`
    )
  }
  return response
}

export async function uploadReportPicture(
  bytes: Uint8Array,
  mimeType: string,
  category: "report" | "avatar" = "report"
) {
  const folder = process.env.GOOGLE_DRIVE_FOLDER_ID?.trim()
  if (!folder) throw new Error("Google Drive report folder is not configured.")
  const boundary = randomUUID()
  const extension =
    mimeType === "image/jpeg"
      ? "jpg"
      : mimeType === "image/png"
        ? "png"
        : "webp"
  const body = Buffer.concat([
    Buffer.from(
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: `${category}-${randomUUID()}.${extension}`, parents: [folder] })}\r\n--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`
    ),
    bytes,
    Buffer.from(`\r\n--${boundary}--\r\n`),
  ])
  const response = await driveRequest(
    "upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields=id",
    {
      method: "POST",
      headers: { "Content-Type": `multipart/related; boundary=${boundary}` },
      body,
    }
  )
  const result = await response.json()
  if (typeof result.id !== "string")
    throw new Error("Google Drive returned an invalid file reference.")
  return { id: result.id as string, mime_type: mimeType }
}
