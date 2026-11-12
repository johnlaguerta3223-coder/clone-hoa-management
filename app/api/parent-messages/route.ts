import { z } from "zod"
import { randomUUID } from "node:crypto"
import { getCurrentSession } from "@/lib/session"
import { getAdminDatabase } from "@/lib/firebase-admin"
import { parseAccessRole } from "@/lib/access-control"
import { recordId } from "@/lib/management-validation"
import {
  normalizePhilippineMobile,
  sendParentSms,
} from "@/lib/parent-messaging"
import { sendParentEmail } from "@/lib/mail"

export const runtime = "nodejs"
const schema = z
  .object({
    student_id: recordId,
    channel: z.enum(["email", "sms"]),
    subject: z
      .string()
      .trim()
      .max(150)
      .regex(/^[^\r\n]*$/)
      .default("Student Wellbeing"),
    message: z.string().trim().min(1).max(3000),
  })
  .strict()
const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } })

export async function POST(request: Request) {
  try {
    const session = await getCurrentSession()
    if (!session) return json({ error: "Sign in to continue." }, 401)
    if (session.role > 2)
      return json(
        {
          error: "Only the root administrator and prefect can contact parents.",
        },
        403
      )
    if (request.headers.get("origin") !== new URL(request.url).origin)
      return json({ error: "Invalid request origin." }, 403)
    if (!request.headers.get("content-type")?.includes("application/json"))
      return json({ error: "Send a JSON request." }, 400)
    const body = schema.parse(await request.json())
    if (body.channel === "sms" && body.message.length > 1000)
      return json(
        { error: "Text messages must be 1,000 characters or fewer." },
        400
      )
    const db = getAdminDatabase()
    const [accountSnapshot, infoSnapshot] = await Promise.all([
      db.ref(`accounts/${body.student_id}`).get(),
      db.ref(`information/${body.student_id}`).get(),
    ])
    if (parseAccessRole(accountSnapshot.val()?.access_role) !== 5)
      return json({ error: "Student not found." }, 404)
    const info = infoSnapshot.val() ?? {}
    let recipient: string
    try {
      recipient =
        body.channel === "email"
          ? z.string().trim().email().parse(info.mother_email)
          : normalizePhilippineMobile(String(info.mother_phone_number || ""))
    } catch {
      return json(
        {
          error: `Update the mother's ${body.channel === "email" ? "email" : "Philippine mobile number"} in the student's emergency contacts first.`,
        },
        400
      )
    }
    // Reserve before contacting the provider to prevent double clicks / concurrent sends.
    const now = Date.now()
    const reservation = await db
      .ref(`parent_message_limits/${body.student_id}/${body.channel}`)
      .transaction((last: number | null) => {
        if (last && now - last < 60000) return
        return now
      })
    if (!reservation.committed)
      return json(
        {
          error:
            "Wait one minute before sending another message to this contact.",
        },
        429
      )
    const id = randomUUID()
    const audit = db.ref(`parent_messages/${id}`)
    await audit.set({
      student_id: body.student_id,
      channel: body.channel,
      created_by: session.userId,
      created_at: now,
      status: "pending",
    })
    try {
      const providerId =
        body.channel === "sms"
          ? await sendParentSms(recipient, body.message)
          : (await sendParentEmail(
              recipient,
              body.subject || "Student Wellbeing",
              body.message
            ),
            null)
      // A logging failure after acceptance must not report a send failure and invite duplicates.
      await audit
        .update({ status: "accepted", provider_id: providerId })
        .catch(() => console.error("Parent message audit update failed", id))
      return json({
        success: true,
        message:
          body.channel === "sms"
            ? "Text message queued for delivery."
            : "Email accepted for delivery.",
      })
    } catch {
      await audit.update({ status: "unconfirmed" }).catch(() => {})
      return json(
        {
          error:
            "Delivery could not be confirmed. Check the messaging provider's history and configuration before retrying.",
        },
        502
      )
    }
  } catch (error) {
    if (error instanceof z.ZodError || error instanceof SyntaxError)
      return json(
        { error: "Check the recipient selection and message fields." },
        400
      )
    return json(
      { error: "Unable to send the message. Please try again later." },
      500
    )
  }
}
