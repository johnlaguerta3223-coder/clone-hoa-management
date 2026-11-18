import { z } from "zod"
import { getAdminAuth, getAdminDatabase } from "@/lib/firebase-admin"
import { loadResidences, normalizeRegistrationKey } from "@/lib/workspace-data"

export const runtime = "nodejs"

const registerResidenceSchema = z
  .object({
    registration_no: z
      .string()
      .trim()
      .min(1, "DSHUD NCR Registration No. is required.")
      .max(120),
    email: z.string().trim().email("Enter a valid email address."),
    username: z
      .string()
      .trim()
      .min(3, "Username must be at least 3 characters.")
      .max(80)
      .regex(
        /^[A-Za-z0-9._-]+$/,
        "Username can only use letters, numbers, dots, underscores, and hyphens."
      ),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(128),
    confirm_password: z.string(),
    terms_accepted: z.literal(true, {
      error: "You must accept the Terms and Conditions to register.",
    }),
    terms_version: z.string().trim().min(1).max(120).optional().default("default-v1"),
  })
  .refine((value) => value.password === value.confirm_password, {
    message: "Passwords do not match.",
  })

export async function POST(request: Request) {
  let createdUid: string | null = null
  try {
    const input = registerResidenceSchema.parse(await request.json())
    const normalizedInputReg = input.registration_no.trim().toLowerCase()
    const normalizedKey = normalizeRegistrationKey(input.registration_no)
    const email = input.email.trim().toLowerCase()
    const username = input.username.trim().toLowerCase()

    const residences = await loadResidences()
    const matchedResidence = residences.find(
      (item) =>
        item.registration_no.trim().toLowerCase() === normalizedInputReg ||
        item.id === normalizedKey
    )

    if (!matchedResidence || matchedResidence.is_deleted === 1) {
      return Response.json(
        {
          error:
            "DSHUD NCR Registration No. does not match any active Residence record. Account cannot be registered.",
        },
        { status: 404 }
      )
    }

    if (!matchedResidence.active) {
      return Response.json(
        {
          error:
            "This DSHUD NCR Registration No. is currently inactive. Please contact the HOA administrator.",
        },
        { status: 403 }
      )
    }

    const db = getAdminDatabase()
    const [accountsSnap, infoSnap] = await Promise.all([
      db.ref("accounts").get(),
      db.ref("information").get(),
    ])
    const accounts = (accountsSnap.val() ?? {}) as Record<
      string,
      {
        username?: unknown
        dshud_registration_no?: unknown
      }
    >
    const info = (infoSnap.val() ?? {}) as Record<
      string,
      { username?: unknown }
    >

    if (
      matchedResidence.account_id &&
      accounts[matchedResidence.account_id]
    ) {
      return Response.json(
        {
          error:
            "This DSHUD NCR Registration No. is already registered to an account.",
        },
        { status: 409 }
      )
    }

    const regAlreadyUsed = Object.values(accounts).some(
      (acc) =>
        typeof acc?.dshud_registration_no === "string" &&
        acc.dshud_registration_no.trim().toLowerCase() === normalizedInputReg
    )
    if (regAlreadyUsed) {
      return Response.json(
        {
          error:
            "This DSHUD NCR Registration No. is already registered to an account.",
        },
        { status: 409 }
      )
    }

    const usernameTaken =
      Object.values(accounts).some(
        (acc) =>
          typeof acc?.username === "string" &&
          acc.username.trim().toLowerCase() === username
      ) ||
      Object.values(info).some(
        (rec) =>
          typeof rec?.username === "string" &&
          rec.username.trim().toLowerCase() === username
      )

    if (usernameTaken) {
      return Response.json(
        { error: "Username is already in use." },
        { status: 409 }
      )
    }

    const user = await getAdminAuth().createUser({
      email,
      password: input.password,
      displayName: matchedResidence.name,
      emailVerified: true,
    })
    createdUid = user.uid

    const now = Date.now()
    await db.ref().update({
      [`accounts/${user.uid}`]: {
        user_id: user.uid,
        email,
        username,
        access_role: 4,
        dshud_registration_no: matchedResidence.registration_no,
        terms_version: input.terms_version,
        terms_accepted_at: now,
        active: true,
        is_deleted: 0,
        email_verified: true,
        created_at: now,
        updated_at: now,
        created_by: user.uid,
        added_by: "Self-registered",
      },
      [`information/${user.uid}`]: {
        user_id: user.uid,
        full_name: matchedResidence.name,
        first_name: matchedResidence.first_name,
        middle_name: matchedResidence.middle_name,
        last_name: matchedResidence.last_name,
        suffix_name: matchedResidence.suffix_name,
        mobile_number: matchedResidence.contact,
        barangay: matchedResidence.barangay,
        street: matchedResidence.subdivision,
        full_address: `${matchedResidence.subdivision}, ${matchedResidence.barangay}`,
        username,
        dshud_registration_no: matchedResidence.registration_no,
        created_at: now,
        updated_at: now,
      },
      [`residences/${matchedResidence.id}/account_id`]: user.uid,
      [`residences/${matchedResidence.id}/email`]:
        matchedResidence.email || email,
      [`residences/${matchedResidence.id}/updated_at`]: now,
      [`residences/${matchedResidence.id}/logs/log_${now}`]: {
        action: "Account Registered",
        details: `Residence account registered with username "${username}" (${email}).`,
        actor_name: matchedResidence.name,
        actor_id: user.uid,
        created_at: now,
      },
    })

    return Response.json({
      success: true,
      residenceName: matchedResidence.name,
      registrationNo: matchedResidence.registration_no,
    })
  } catch (error) {
    if (createdUid) {
      await getAdminAuth()
        .deleteUser(createdUid)
        .catch(() => {})
    }
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: error.issues[0]?.message || "Check the registration fields." },
        { status: 400 }
      )
    }
    if (typeof error === "object" && error && "code" in error) {
      const code = String((error as { code?: unknown }).code)
      if (code === "auth/email-already-exists") {
        return Response.json(
          { error: "An account with that email already exists." },
          { status: 409 }
        )
      }
      if (code === "auth/invalid-email") {
        return Response.json(
          { error: "Enter a valid email address." },
          { status: 400 }
        )
      }
    }
    console.error("Residence registration failed", error)
    return Response.json(
      { error: "Unable to register residence account." },
      { status: 500 }
    )
  }
}
