import { randomInt, randomUUID } from "node:crypto"

import {
  RESEND_COOLDOWN_MS,
  RateLimitError,
  VERIFICATION_TTL_MS,
  consumeRateLimit,
  getRequestIp,
  hashVerificationCode,
  privateIdentifier,
} from "@/lib/auth-security"
import {
  normalizeEmail,
  sendVerificationCodeSchema,
} from "@/lib/registration"

export const runtime = "nodejs"
export const maxDuration = 60

const FAILURE_REFERENCES: Record<string, string> = {
  "initializing server services": "SERVER_INITIALIZATION",
  "accessing Firebase Database": "FIREBASE_DATABASE",
  "checking Firebase Authentication": "FIREBASE_AUTH",
  "creating the Firebase verification record": "FIREBASE_VERIFICATION_WRITE",
  "sending the verification email": "SMTP_SEND",
  "finalizing the Firebase verification record": "FIREBASE_FINALIZE",
}

function errorResponse(message: string, status: number, retryAfter?: number) {
  return Response.json(
    { success: false, error: message },
    {
      status,
      headers: retryAfter ? { "Retry-After": String(retryAfter) } : undefined,
    }
  )
}

function firebaseErrorCode(error: unknown) {
  return typeof error === "object" && error && "code" in error
    ? String(error.code)
    : ""
}

function serviceFailureResponse(failureStage: string) {
  const reference = FAILURE_REFERENCES[failureStage] ?? "VERIFICATION_SERVICE"

  return Response.json(
    {
      success: false,
      error: `We could not send a verification code right now. Reference: ${reference}.`,
      code: reference,
    },
    { status: 500 }
  )
}

export async function POST(request: Request) {
  let body: unknown

  try {
    body = await request.json()
  } catch {
    return errorResponse("Invalid request body.", 400)
  }

  const parsed = sendVerificationCodeSchema.safeParse(body)

  if (!parsed.success) {
    return errorResponse("Enter a valid email address.", 400)
  }

  const email = normalizeEmail(parsed.data.email)
  let failureStage = "initializing server services"

  try {
    const [{ getAdminAuth, getAdminDatabase }, { sendVerificationEmail }] =
      await Promise.all([import("@/lib/firebase-admin"), import("@/lib/mail")])

    failureStage = "accessing Firebase Database"
    const database = getAdminDatabase()
    const emailKey = privateIdentifier(`email:${email}`)
    const ipKey = privateIdentifier(`ip:${getRequestIp(request)}`)

    await consumeRateLimit(database, {
      key: `ip/${ipKey}`,
      maximum: 30,
      windowMs: 60 * 60 * 1000,
    })
    await consumeRateLimit(database, {
      key: `email/${emailKey}`,
      maximum: 5,
      windowMs: 60 * 60 * 1000,
      cooldownMs: RESEND_COOLDOWN_MS,
    })

    const activeReference = database.ref(
      `active_email_verifications/${emailKey}`
    )
    const activeSnapshot = await activeReference.get()
    const activeVerificationId = activeSnapshot.val()

    if (typeof activeVerificationId === "string") {
      const activeVerification = (
        await database
          .ref(`email_verifications/${activeVerificationId}`)
          .get()
      ).val()

      if (activeVerification?.verified === true) {
        return errorResponse(
          "Account creation is already in progress. Please wait a moment.",
          409
        )
      }
    }

    failureStage = "checking Firebase Authentication"
    try {
      await getAdminAuth().getUserByEmail(email)
      return errorResponse(
        "A verification code cannot be sent to this email address.",
        400
      )
    } catch (error) {
      if (firebaseErrorCode(error) !== "auth/user-not-found") {
        throw error
      }
    }

    const verificationId = randomUUID()
    const code = String(randomInt(100000, 1000000))
    const now = Date.now()
    const verificationReference = database.ref(
      `email_verifications/${verificationId}`
    )

    failureStage = "creating the Firebase verification record"
    await verificationReference.set({
      email,
      code_hash: hashVerificationCode(verificationId, email, code),
      expires_at: now + VERIFICATION_TTL_MS,
      created_at: now,
      attempts: 0,
      verified: false,
    })

    failureStage = "sending the verification email"
    try {
      await sendVerificationEmail(email, code)

      failureStage = "finalizing the Firebase verification record"
      const updates: Record<string, string | null> = {
        [`active_email_verifications/${emailKey}`]: verificationId,
      }

      if (
        typeof activeVerificationId === "string" &&
        activeVerificationId !== verificationId
      ) {
        updates[`email_verifications/${activeVerificationId}`] = null
      }

      await database.ref().update(updates)
    } catch (error) {
      await verificationReference.remove().catch(() => undefined)
      throw error
    }

    return Response.json({ success: true, verification_id: verificationId })
  } catch (error) {
    if (error instanceof RateLimitError) {
      return errorResponse(error.message, 429, error.retryAfterSeconds)
    }

    console.error(
      `Unable to send a registration verification email while ${failureStage}`,
      error
    )
    return serviceFailureResponse(failureStage)
  }
}
