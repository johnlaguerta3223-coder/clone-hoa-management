import { randomUUID } from "node:crypto"
import { z } from "zod"
import { loadTerms } from "@/lib/terms-data"

import type { Reference } from "firebase-admin/database"

import {
  MAX_VERIFICATION_ATTEMPTS,
  hashesMatch,
  hashVerificationCode,
  privateIdentifier,
} from "@/lib/auth-security"
import { getAdminAuth, getAdminDatabase } from "@/lib/firebase-admin"
import { loadCatalog } from "@/lib/workspace-data"
import {
  normalizeEmail,
  normalizeSchoolId,
  registrationSchema,
  gradesBySchoolLevel,
  type RegistrationRequest,
} from "@/lib/registration"

export const runtime = "nodejs"

type VerificationRecord = {
  email?: string
  code_hash?: string
  expires_at?: number
  attempts?: number
  verified?: boolean
  invalidated?: boolean
  processing_token?: string | null
}

type ClaimResult =
  | "claimed"
  | "missing"
  | "email_mismatch"
  | "expired"
  | "too_many_attempts"
  | "incorrect"
  | "processing"

function errorResponse(message: string, status: number) {
  return Response.json({ success: false, error: message }, { status })
}

function firebaseErrorCode(error: unknown) {
  return typeof error === "object" && error && "code" in error
    ? String(error.code)
    : ""
}

async function claimVerification(
  reference: Reference,
  request: RegistrationRequest,
  email: string,
  processingToken: string
) {
  let result: ClaimResult = "missing"
  const submittedHash = hashVerificationCode(
    request.verification_id,
    email,
    request.code
  )
  const now = Date.now()

  const transaction = await reference.transaction(
    (current: VerificationRecord | null) => {
      if (!current) {
        result = "missing"
        // Returning undefined aborts a Realtime Database transaction. On a
        // cold request the local transaction cache starts empty even when the
        // record exists on the server, so return null and let Firebase compare
        // with the server state and retry with the actual record.
        return null
      }

      if (current.email !== email) {
        result = "email_mismatch"
        return
      }

      if (typeof current.expires_at !== "number" || now > current.expires_at) {
        result = "expired"
        return null
      }

      const attempts = current.attempts ?? 0

      if (current.invalidated || attempts >= MAX_VERIFICATION_ATTEMPTS) {
        result = "too_many_attempts"
        return { ...current, invalidated: true }
      }

      if (current.verified || current.processing_token) {
        result = "processing"
        return
      }

      if (
        typeof current.code_hash !== "string" ||
        !hashesMatch(current.code_hash, submittedHash)
      ) {
        const nextAttempts = attempts + 1
        result =
          nextAttempts >= MAX_VERIFICATION_ATTEMPTS
            ? "too_many_attempts"
            : "incorrect"
        return {
          ...current,
          attempts: nextAttempts,
          invalidated: nextAttempts >= MAX_VERIFICATION_ATTEMPTS,
        }
      }

      result = "claimed"
      return {
        ...current,
        verified: true,
        processing_token: processingToken,
      }
    },
    undefined,
    false
  )

  // The transaction callback can run more than once; preserve its final state
  // without letting TypeScript narrow the closure variable to its initializer.
  return { result: result as ClaimResult, committed: transaction.committed }
}

async function releaseVerificationClaim(
  reference: Reference,
  processingToken: string
) {
  await reference.transaction(
    (current: VerificationRecord | null) => {
      if (!current || current.processing_token !== processingToken) {
        return
      }

      return { ...current, verified: false, processing_token: null }
    },
    undefined,
    false
  )
}

async function releaseSchoolIdReservation(
  reference: Reference,
  reservation: string
) {
  await reference.transaction(
    (current: unknown) => (current === reservation ? null : undefined),
    undefined,
    false
  )
}

export async function POST(request: Request) {
  let body: unknown

  try {
    body = await request.json()
  } catch {
    return errorResponse("Invalid request body.", 400)
  }

  const parsed = registrationSchema.extend({
    terms_accepted: z.literal(true, { error: "You must accept the Terms and Service Agreement." }),
    terms_version: z.string().min(1, "You must accept the Terms and Service Agreement."),
  }).safeParse(body)

  if (!parsed.success) {
    return errorResponse(
      parsed.error.issues[0]?.message ||
        "Please check the registration details and try again.",
      400
    )
  }

  const data = parsed.data
  const email = normalizeEmail(data.email)
  const normalizedSchoolId = normalizeSchoolId(data.school_id_number)
  const processingToken = randomUUID()
  const reservation = `__reserved__:${data.verification_id}:${processingToken}`
  const database = getAdminDatabase()
  const verificationReference = database.ref(
    `email_verifications/${data.verification_id}`
  )

  try {
    const terms = await loadTerms()
    if (!terms || terms.version !== data.terms_version) {
      return errorResponse("The agreement has changed or is unavailable. Please review and accept the latest terms in step 5.", 412)
    }
    const catalog = await loadCatalog()
    const school = catalog.schoolLevels.find(
      (s) => s.active && s.name === data.school_level
    )
    const year = catalog.yearLevels.find(
      (y) => y.active && y.parent_id === school?.id && y.name === data.grade
    )
    const section = catalog.sections.find(
      (s) => s.active && s.parent_id === year?.id && s.name === data.section
    )
    if (
      catalog.schoolLevels.length
        ? !section
        : !gradesBySchoolLevel[data.school_level]?.includes(data.grade)
    ) {
      return errorResponse(
        "Select an active school level, year level and section. School choices may have changed; please refresh the registration page.",
        400
      )
    }
    const claim = await claimVerification(
      verificationReference,
      data,
      email,
      processingToken
    )

    if (claim.result === "expired") {
      return errorResponse(
        "Your verification code has expired. Please request a new code.",
        400
      )
    }

    if (claim.result === "too_many_attempts") {
      return errorResponse(
        "Too many incorrect attempts. Please request a new verification code.",
        429
      )
    }

    if (claim.result === "incorrect") {
      return errorResponse("The verification code is incorrect.", 400)
    }

    if (claim.result === "processing") {
      return errorResponse(
        "This verification request is already being processed.",
        409
      )
    }

    if (claim.result === "email_mismatch") {
      return errorResponse(
        "The email address does not match this verification request.",
        400
      )
    }

    if (claim.result !== "claimed" || !claim.committed) {
      return errorResponse(
        "This verification request is no longer valid. Please request a new code.",
        400
      )
    }

    const schoolIdReference = database.ref(
      `school_id_index/${normalizedSchoolId}`
    )
    const schoolReservation = await schoolIdReference.transaction(
      (current) => (current === null ? reservation : undefined),
      undefined,
      false
    )

    if (!schoolReservation.committed) {
      await releaseVerificationClaim(verificationReference, processingToken)
      return errorResponse("This School ID Number is already registered.", 409)
    }

    try {
      try {
        await getAdminAuth().getUserByEmail(email)
        await releaseSchoolIdReservation(schoolIdReference, reservation)
        await releaseVerificationClaim(verificationReference, processingToken)
        return errorResponse(
          "An account cannot be created with these credentials.",
          409
        )
      } catch (error) {
        if (firebaseErrorCode(error) !== "auth/user-not-found") {
          throw error
        }
      }

      const user = await getAdminAuth().createUser({
        email,
        password: data.password,
        emailVerified: true,
      })
      const timestamp = Date.now()
      const fullName = [
        data.prefix,
        data.first_name,
        data.middle_name,
        data.last_name,
        data.suffix_name,
      ]
        .filter(Boolean)
        .join(" ")
      const fullAddress = [
        data.street,
        data.barangay,
        data.city,
        data.province,
        data.region,
      ]
        .filter(Boolean)
        .join(", ")

      try {
        await database.ref().update({
          [`accounts/${user.uid}`]: {
            user_id: user.uid,
            email,
            access_role: 5,
            active: true,
            email_verified: true,
            terms_acceptance: { version: terms.version, accepted_at: timestamp },
            created_at: timestamp,
            updated_at: timestamp,
          },
          [`information/${user.uid}`]: {
            user_id: user.uid,
            school_id_number: data.school_id_number.trim(),
            prefix: data.prefix,
            first_name: data.first_name,
            middle_name: data.middle_name,
            last_name: data.last_name,
            suffix_name: data.suffix_name,
            full_name: fullName,
            gender: data.gender,
            religion: data.religion,
            birthday: data.birthday,
            mobile_number: data.mobile_number,
            mother_name: data.mother_name,
            mother_email: data.mother_email,
            mother_phone_number: data.mother_phone_number,
            mother_occupation: data.mother_occupation,
            father_name: data.father_name,
            father_email: data.father_email,
            father_phone_number: data.father_phone_number,
            father_occupation: data.father_occupation,
            region: data.region,
            province: data.province,
            city: data.city,
            barangay: data.barangay,
            street: data.street,
            full_address: fullAddress,
            created_at: timestamp,
            updated_at: timestamp,
          },
          [`school_information/${user.uid}`]: {
            user_id: user.uid,
            school_level: data.school_level,
            grade: data.grade,
            section: data.section,
            section_id: section?.id || "",
            created_at: timestamp,
            updated_at: timestamp,
          },
          [`school_id_index/${normalizedSchoolId}`]: user.uid,
          [`email_verifications/${data.verification_id}`]: null,
        })
      } catch (error) {
        await getAdminAuth()
          .deleteUser(user.uid)
          .catch((cleanupError) => {
            console.error(
              "Unable to remove an incomplete Authentication user",
              cleanupError
            )
          })
        await releaseSchoolIdReservation(schoolIdReference, reservation)
        await releaseVerificationClaim(verificationReference, processingToken)
        throw error
      }

      const activeKey = privateIdentifier(`email:${email}`)
      await database
        .ref(`active_email_verifications/${activeKey}`)
        .transaction(
          (current) => (current === data.verification_id ? null : undefined),
          undefined,
          false
        )
        .catch((cleanupError) => {
          console.error(
            "Unable to clear the active verification pointer",
            cleanupError
          )
        })

      return Response.json({ success: true })
    } catch (error) {
      await releaseSchoolIdReservation(schoolIdReference, reservation).catch(
        () => undefined
      )
      await releaseVerificationClaim(
        verificationReference,
        processingToken
      ).catch(() => undefined)
      throw error
    }
  } catch (error) {
    console.error("Unable to complete student registration", error)
    return errorResponse(
      "We could not create your account right now. Please try again.",
      500
    )
  }
}
