import { z } from "zod"
import { getAdminAuth, getAdminDatabase } from "@/lib/firebase-admin"
import {
  consumeRateLimit,
  getRequestIp,
  privateIdentifier,
  RateLimitError,
} from "@/lib/auth-security"
import { sendPasswordResetEmail } from "@/lib/mail"

export const runtime = "nodejs"

export async function POST(request: Request) {
  const parsed = z
    .object({ email: z.string().trim().email().max(254) })
    .safeParse(await request.json().catch(() => null))
  if (!parsed.success)
    return Response.json(
      { error: "Enter a valid email address." },
      { status: 400 }
    )

  try {
    // Use a configured origin so request headers cannot redirect reset emails.
    const origin = process.env.APP_URL?.trim()
    if (!origin)
      throw new Error("APP_URL is required for password reset emails.")
    const appUrl = new URL(origin)
    if (
      !["http:", "https:"].includes(appUrl.protocol) ||
      appUrl.username ||
      appUrl.password
    )
      throw new Error("APP_URL must be an HTTP or HTTPS website URL.")
    const resetUrl = new URL("/change-password", origin)
    const email = parsed.data.email.toLowerCase()
    const database = getAdminDatabase()
    await consumeRateLimit(database, {
      key: `password_reset_ip/${privateIdentifier(getRequestIp(request))}`,
      maximum: 30,
      windowMs: 60 * 60 * 1000,
    })
    await consumeRateLimit(database, {
      key: `password_reset_email/${privateIdentifier(email)}`,
      maximum: 5,
      windowMs: 60 * 60 * 1000,
      cooldownMs: 60 * 1000,
    })

    try {
      const link = new URL(
        await getAdminAuth().generatePasswordResetLink(email)
      )
      const code = link.searchParams.get("oobCode")
      if (!code) throw new Error("Missing password reset code")
      resetUrl.searchParams.set("oobCode", code)
      await sendPasswordResetEmail(email, resetUrl.toString())
    } catch (error) {
      if (!(
        typeof error === "object" &&
        error &&
        "code" in error &&
        error.code === "auth/user-not-found"
      ))
        throw error
    }
    return Response.json({ success: true })
  } catch (error) {
    if (error instanceof RateLimitError) {
      return Response.json(
        { error: "Too many reset requests. Please wait before trying again." },
        {
          status: 429,
          headers: { "Retry-After": String(error.retryAfterSeconds) },
        }
      )
    }
    console.error("[forgot-password]", error) // add this
    return Response.json(
      {
        error:
          "Unable to send a reset email right now. Please try again later.",
      },
      { status: 500 }
    )
  }
}
