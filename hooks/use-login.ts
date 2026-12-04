"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"

import { signInStudent } from "@/services/auth-service"

export function useLogin() {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState("")

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setIsSubmitting(true)

    const formData = new FormData(event.currentTarget)
    const email = String(formData.get("email") ?? "").trim()
    const password = String(formData.get("password") ?? "")

    try {
      const { access_role } = await signInStudent(email, password, {
        blockCollectorOnDesktop: true,
      })
      router.replace(access_role === 4 ? "/terminal" : "/dashboard")
      router.refresh()
    } catch (signInError) {
      setError(
        signInError instanceof Error &&
          !signInError.message.startsWith("Firebase:")
          ? signInError.message
          : "Unable to sign in. Check your email and password and try again."
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return { error, handleSubmit, isSubmitting }
}
