import "server-only"

import { createHmac, timingSafeEqual } from "node:crypto"

import type { Database } from "firebase-admin/database"

export const VERIFICATION_TTL_MS = 10 * 60 * 1000
export const RESEND_COOLDOWN_MS = 60 * 1000
export const MAX_VERIFICATION_ATTEMPTS = 5

function verificationSecret() {
  const secret = process.env.EMAIL_VERIFICATION_SECRET

  if (!secret || secret.length < 32) {
    throw new Error(
      "EMAIL_VERIFICATION_SECRET must contain at least 32 characters"
    )
  }

  return secret
}

export function hashVerificationCode(
  verificationId: string,
  email: string,
  code: string
) {
  return createHmac("sha256", verificationSecret())
    .update(`${verificationId}:${email}:${code}`)
    .digest("hex")
}

export function hashesMatch(left: string, right: string) {
  const leftBuffer = Buffer.from(left, "hex")
  const rightBuffer = Buffer.from(right, "hex")

  return (
    leftBuffer.length > 0 &&
    leftBuffer.length === rightBuffer.length &&
    timingSafeEqual(leftBuffer, rightBuffer)
  )
}

export function privateIdentifier(value: string) {
  return createHmac("sha256", verificationSecret())
    .update(value)
    .digest("hex")
}

export function getRequestIp(request: Request) {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown"
  )
}

type LimitOptions = {
  key: string
  maximum: number
  windowMs: number
  cooldownMs?: number
}

export class RateLimitError extends Error {
  constructor(
    message: string,
    public readonly retryAfterSeconds: number
  ) {
    super(message)
  }
}

export async function consumeRateLimit(
  database: Database,
  { key, maximum, windowMs, cooldownMs = 0 }: LimitOptions
) {
  const now = Date.now()
  let retryAfterMs = 0
  let rejection: "cooldown" | "maximum" | null = null

  const result = await database
    .ref(`registration_rate_limits/${key}`)
    .transaction(
      (current: { count?: number; window_started_at?: number; last_at?: number } | null) => {
        const windowStartedAt = current?.window_started_at ?? 0
        const lastAt = current?.last_at ?? 0

        if (!current || now - windowStartedAt >= windowMs) {
          rejection = null
          return { count: 1, window_started_at: now, last_at: now }
        }

        if (cooldownMs > 0 && now - lastAt < cooldownMs) {
          rejection = "cooldown"
          retryAfterMs = cooldownMs - (now - lastAt)
          return
        }

        if ((current.count ?? 0) >= maximum) {
          rejection = "maximum"
          retryAfterMs = windowMs - (now - windowStartedAt)
          return
        }

        rejection = null
        return {
          count: (current.count ?? 0) + 1,
          window_started_at: windowStartedAt,
          last_at: now,
        }
      },
      undefined,
      false
    )

  if (!result.committed) {
    const seconds = Math.max(1, Math.ceil(retryAfterMs / 1000))
    const message =
      rejection === "cooldown"
        ? `Please wait ${seconds} seconds before requesting another code.`
        : "Too many verification emails were requested. Please try again later."

    throw new RateLimitError(message, seconds)
  }
}
