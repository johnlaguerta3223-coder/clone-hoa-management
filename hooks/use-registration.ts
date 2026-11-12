"use client"

import { useEffect, useState, type FormEvent } from "react"

import {
  registerStudent,
  sendRegistrationCode,
  type RegistrationDraft,
} from "@/services/registration-service"
import { ApiError } from "@/services/api-client"

type RegistrationStage = "form" | "verify" | "success"

const EMPTY_OTP = ["", "", "", "", "", ""]
const INITIAL_DRAFT: RegistrationDraft = {
  school_id_number: "",
  prefix: "",
  first_name: "",
  middle_name: "",
  last_name: "",
  suffix_name: "",
  gender: "",
  gender_other: "",
  religion: "",
  religion_other: "",
  birthday: "",
  mobile_number: "",
  mother_name: "",
  mother_email: "",
  mother_phone_number: "",
  mother_occupation: "",
  father_name: "",
  father_email: "",
  father_phone_number: "",
  father_occupation: "",
  region: "",
  region_other: "",
  province: "",
  province_other: "",
  city: "",
  city_other: "",
  barangay: "",
  barangay_other: "",
  street: "",
  school_level: "",
  grade: "",
  section: "",
  email: "",
  password: "",
  confirm_password: "",
}

function messageFrom(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

export function useRegistration(
  onCreate?: (draft: RegistrationDraft) => Promise<void>
) {
  const [stage, setStage] = useState<RegistrationStage>("form")
  const [step, setStep] = useState(1)
  const [draft, setDraft] = useState(INITIAL_DRAFT)
  const [verificationId, setVerificationId] = useState("")
  const [otp, setOtp] = useState(EMPTY_OTP)
  const [cooldown, setCooldown] = useState(0)
  const [error, setError] = useState("")
  const [isSending, setIsSending] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setInterval(
      () => setCooldown((current) => Math.max(0, current - 1)),
      1000
    )
    return () => window.clearInterval(timer)
  }, [cooldown])

  function updateDraft(name: keyof RegistrationDraft, value: string) {
    setDraft((current) => ({
      ...current,
      [name]: value,
      ...(name === "school_level" && current.school_level !== value
        ? { grade: "", section: "" }
        : {}),
      ...(name === "grade" && current.grade !== value ? { section: "" } : {}),
      ...(name === "gender" && value !== "Other" ? { gender_other: "" } : {}),
      ...(name === "religion" && value !== "Other"
        ? { religion_other: "" }
        : {}),
      ...(name === "region" && value !== "Other" ? { region_other: "" } : {}),
      ...(name === "province" && value !== "Other"
        ? { province_other: "" }
        : {}),
      ...(name === "city" && value !== "Other" ? { city_other: "" } : {}),
      ...(name === "barangay" && value !== "Other"
        ? { barangay_other: "" }
        : {}),
    }))
  }

  function goToStep(nextStep: number) {
    setError("")
    setStep(nextStep)
  }

  function changeEmail() {
    setError("")
    setOtp(EMPTY_OTP)
    setStep(4)
    setStage("form")
  }

  async function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSending) return
    setError("")

    if (step === 4 && draft.password !== draft.confirm_password) {
      setError("Passwords do not match.")
      return
    }
    if (step === 4 && draft.password.length < 8) {
      setError("Password must contain at least 8 characters.")
      return
    }
    if (step < 5) {
      setStep((current) => current + 1)
      return
    }

    if (!onCreate && !draft.terms_version) {
      setError("Read and accept the Terms and Service Agreement before submitting.")
      return
    }
    setIsSending(true)
    try {
      if (onCreate) {
        await onCreate(draft)
        return
      }
      setVerificationId(await sendRegistrationCode(draft.email))
      setOtp(EMPTY_OTP)
      setCooldown(60)
      setStage("verify")
    } catch (requestError) {
      setError(messageFrom(requestError, "Unable to send a verification code."))
    } finally {
      setIsSending(false)
    }
  }

  async function handleResend() {
    if (cooldown > 0 || isSending) return
    setError("")
    setIsSending(true)
    try {
      setVerificationId(await sendRegistrationCode(draft.email, verificationId))
      setOtp(EMPTY_OTP)
      setCooldown(60)
    } catch (requestError) {
      setError(
        messageFrom(requestError, "Unable to resend the verification code.")
      )
    } finally {
      setIsSending(false)
    }
  }

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const code = otp.join("")
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the complete 6-digit verification code.")
      return
    }

    setError("")
    setIsVerifying(true)
    try {
      await registerStudent(draft, verificationId, code)
      setStage("success")
    } catch (requestError) {
      setError(messageFrom(requestError, "Unable to create your account."))
      if (requestError instanceof ApiError && requestError.status === 412) {
        updateDraft("terms_version", "")
        setStep(5)
        setStage("form")
      }
      setOtp(EMPTY_OTP)
    } finally {
      setIsVerifying(false)
    }
  }

  return {
    changeEmail,
    cooldown,
    draft,
    error,
    goToStep,
    handleFormSubmit,
    handleResend,
    handleVerify,
    isSending,
    isVerifying,
    otp,
    setOtp,
    stage,
    step,
    updateDraft,
  }
}
