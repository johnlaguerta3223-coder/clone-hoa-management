import { requestJson } from "@/services/api-client"

export type RegistrationDraft = {
  terms_version?: string
  school_id_number: string
  prefix: string
  first_name: string
  middle_name: string
  last_name: string
  suffix_name: string
  gender: string
  gender_other: string
  religion: string
  religion_other: string
  birthday: string
  mobile_number: string
  mother_name: string
  mother_email: string
  mother_phone_number: string
  mother_occupation: string
  father_name: string
  father_email: string
  father_phone_number: string
  father_occupation: string
  region: string
  region_other: string
  province: string
  province_other: string
  city: string
  city_other: string
  barangay: string
  barangay_other: string
  street: string
  school_level: string
  grade: string
  section: string
  email: string
  password: string
  confirm_password: string
}

type VerificationResponse = {
  success: boolean
  verification_id: string
}

export async function sendRegistrationCode(
  email: string,
  previousVerificationId?: string
) {
  const result = await requestJson<VerificationResponse>(
    "/api/auth/send-verification-code",
    {
      method: "POST",
      body: JSON.stringify({
        email,
        ...(previousVerificationId
          ? { verification_id: previousVerificationId }
          : {}),
      }),
    },
    "Unable to send a verification code."
  )

  if (!result.verification_id) {
    throw new Error("Unable to send a verification code.")
  }

  return result.verification_id
}

export async function registerStudent(
  draft: RegistrationDraft,
  verificationId: string,
  code: string
) {
  const registration = normalizeRegistrationDraft(draft)

  await requestJson<{ success: boolean }>(
    "/api/auth/register",
    {
      method: "POST",
      body: JSON.stringify({
        ...registration,
        terms_accepted: Boolean(draft.terms_version),
        verification_id: verificationId,
        code,
      }),
    },
    "Unable to create your account."
  )
}

export function normalizeRegistrationDraft(draft: RegistrationDraft) {
  const registration = {
    ...draft,
    gender: draft.gender === "Other" ? draft.gender_other : draft.gender,
    religion:
      draft.religion === "Other" ? draft.religion_other : draft.religion,
    mobile_number: `+63${draft.mobile_number}`,
    region: draft.region === "Other" ? draft.region_other : draft.region,
    province:
      draft.province === "Other" ? draft.province_other : draft.province,
    city: draft.city === "Other" ? draft.city_other : draft.city,
    barangay:
      draft.barangay === "Other" ? draft.barangay_other : draft.barangay,
  }
  Reflect.deleteProperty(registration, "confirm_password")
  Reflect.deleteProperty(registration, "gender_other")
  Reflect.deleteProperty(registration, "religion_other")
  Reflect.deleteProperty(registration, "region_other")
  Reflect.deleteProperty(registration, "province_other")
  Reflect.deleteProperty(registration, "city_other")
  Reflect.deleteProperty(registration, "barangay_other")

  return registration
}
