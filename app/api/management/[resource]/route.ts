import {
  registrationSchema,
  normalizeEmail,
  normalizeSchoolId,
  gradesBySchoolLevel,
} from "@/lib/registration"
import { randomUUID } from "node:crypto"
import { z } from "zod"
import {
  canAccess,
  parseAccessRole,
  type PagePermission,
} from "@/lib/access-control"
import { getAdminAuth, getAdminDatabase } from "@/lib/firebase-admin"
import { getCurrentSession, type AppSession } from "@/lib/session"
import {
  offensePolicySchema,
  catalogSchema,
  personSchema,
  recordId,
  reportSchema,
  reportUpdateSchema,
  clearanceSchema,
} from "@/lib/management-validation"
import { loadCatalog, loadPeople } from "@/lib/workspace-data"
import type { CatalogItem, Incident, SchoolCatalog } from "@/lib/workspace"
import { profileUpdateSchema } from "@/lib/profile"
import {
  GoogleDriveError,
  driveRequest,
  uploadReportPicture,
} from "@/lib/google-drive"
import { MAX_PICTURE_BYTES, pictureMime } from "@/lib/report-picture"

export const runtime = "nodejs"
const permissions: Record<string, PagePermission> = {
  "offense-policy": "manageSystem",
  profile: "profile",
  password: "manageStudents",
  "school-levels": "manageSystem",
  "year-levels": "manageSystem",
  sections: "manageSystem",
  "incident-types": "manageSystem",
  locations: "manageSystem",
  "manage-students": "manageStudents",
  "manage-teachers": "manageTeachers",
  "manage-staff": "manageStaff",
  "manage-admin": "manageAccessRoles",
  "access-roles": "manageAccessRoles",
  "manage-reports": "manageReports",
  "submit-report": "submitReport",
  "manage-clearance": "manageClearance",
}
class RequestError extends Error {
  constructor(
    message: string,
    readonly status = 400
  ) {
    super(message)
  }
}

function schoolForSection(catalog: SchoolCatalog, id: string) {
  const section = catalog.sections.find((item) => item.id === id && item.active)
  const year = catalog.yearLevels.find(
    (item) => item.id === section?.parent_id && item.active
  )
  const school = catalog.schoolLevels.find(
    (item) => item.id === year?.parent_id && item.active
  )
  if (!section || !year || !school)
    throw new RequestError(
      "Choose an active section with an active school and year level."
    )
  return {
    section_id: id,
    section: section.name,
    grade: year.name,
    school_level: school.name,
  }
}

async function saveCatalog(
  resource: string,
  body: unknown,
  session: AppSession
) {
  const input = catalogSchema.parse(body)
  const flat = ["school-levels", "incident-types", "locations"].includes(
    resource
  )
  if (flat && input.parent_id)
    throw new RequestError("This entry cannot have a parent.")
  if (resource === "incident-types" && input.name.toLowerCase() === "other")
    throw new RequestError("Other is already available in the report form.")
  const reference = getAdminDatabase().ref("school_catalog")
  const id = input.id || randomUUID()
  // One transaction protects duplicate names, parent links and archive constraints.
  await reference.get()
  let failure = ""
  const result = await reference.transaction(
    (current: Record<string, Record<string, CatalogItem>> | null) => {
      failure = ""
      // Returning null prompts a compare/retry when the client's initial cache is empty.
      if (!current && (input.id || !flat)) {
        failure = "Create the parent level first, or reload this record."
        return null
      }
      const catalog = current || {}
      const collection = catalog[resource] || {}
      const existing = collection[id]
      if (input.id && !existing) {
        failure = "The record no longer exists."
        return
      }
      if (
        Object.entries(collection).some(
          ([key, item]) =>
            key !== id &&
            item.name.toLowerCase() === input.name.toLowerCase() &&
            item.parent_id === input.parent_id
        )
      ) {
        failure = "That name already exists in this level."
        return
      }
      const parentResource =
        resource === "sections" ? "year-levels" : "school-levels"
      if (!flat && !catalog[parentResource]?.[input.parent_id]?.active) {
        failure = "Choose an active parent level."
        return
      }
      const childResource =
        resource === "school-levels" ? "year-levels" : "sections"
      if (
        !input.active &&
        ["school-levels", "year-levels"].includes(resource) &&
        Object.values(catalog[childResource] || {}).some(
          (item) => item.active && item.parent_id === id
        )
      ) {
        failure = "Archive the active child levels first."
        return
      }
      if (existing && existing.parent_id !== input.parent_id) {
        failure = "Create a new record to change its parent level."
        return
      }
      return {
        ...catalog,
        [resource]: {
          ...collection,
          [id]: {
            ...(existing?.created_at
              ? { created_at: existing.created_at }
              : !existing
                ? { created_at: Date.now() }
                : {}),
            name: input.name,
            parent_id: flat ? "" : input.parent_id,
            active: input.active,
            updated_at: Date.now(),
            updated_by: session.userId,
          },
        },
      }
    }
  )
  if (!result.committed || !result.snapshot.exists())
    throw new RequestError(
      failure || "The catalog changed. Please reload and try again.",
      409
    )
}

async function createManagedPerson(
  resource: string,
  body: unknown,
  session: AppSession
) {
  const role = (
    {
      "manage-students": 5,
      "manage-teachers": 4,
      "manage-staff": 3,
      "manage-admin": 2,
    } as Record<string, number>
  )[resource]
  if (!role)
    throw new RequestError("Create accounts from their management page.", 403)
  const envelope = z
    .object({
      registration: z.unknown(),
      advisory_sections: z.array(z.string()).max(100).default([]),
    })
    .strict()
    .parse(body)
  const base = registrationSchema.omit({ verification_id: true, code: true })
  const schema =
    role === 5
      ? base
      : base.extend({
          school_id_number: z
            .string()
            .trim()
            .min(3, "Employee Number is required.")
            .max(50)
            .regex(
              /^[A-Za-z0-9][A-Za-z0-9 _-]*$/,
              "Employee Number contains unsupported characters."
            ),
          mother_name: z.string().max(100),
          father_name: z.string().max(100),
          mother_phone_number: z.string().max(25),
          father_phone_number: z.string().max(25),
          school_level: z.string().max(80),
          grade: z.string().max(80),
          section: z.string().max(80),
        })
  const submitted =
    role === 5
      ? envelope.registration
      : (() => {
          const input = z
            .object({ employee_number: z.string() })
            .passthrough()
            .parse(envelope.registration)
          return { ...input, school_id_number: input.employee_number }
        })()
  const data = schema.parse(submitted)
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
    role === 5 &&
    (catalog.schoolLevels.length
      ? !section
      : !gradesBySchoolLevel[data.school_level]?.includes(data.grade))
  )
    throw new RequestError(
      "Select an active school level, year level and section."
    )
  if (role !== 4 && envelope.advisory_sections.length)
    throw new RequestError("Only teachers can have advisory sections.")
  for (const id of envelope.advisory_sections) schoolForSection(catalog, id)
  const db = getAdminDatabase()
  const normalizedId = normalizeSchoolId(data.school_id_number)
  const indexPath = `${role === 5 ? "school_id_index" : "employee_number_index"}/${normalizedId}`
  const index = db.ref(indexPath)
  const reservation = `__reserved__:${randomUUID()}`
  const claim = await index.transaction(
    (current) => (current === null ? reservation : undefined),
    undefined,
    false
  )
  if (!claim.committed)
    throw new RequestError(
      `This ${role === 5 ? "Student Number" : "Employee Number"} is already registered.`,
      409
    )
  let uid: string | undefined
  try {
    const email = normalizeEmail(data.email)
    const fullName = [
      data.prefix,
      data.first_name,
      data.middle_name,
      data.last_name,
      data.suffix_name,
    ]
      .filter(Boolean)
      .join(" ")
    const user = await getAdminAuth().createUser({
      email,
      password: data.password,
      displayName: fullName,
      emailVerified: true,
    })
    uid = user.uid
    const {
      password,
      email: submittedEmail,
      school_level,
      grade,
      section: sectionName,
      school_id_number,
      ...information
    } = data
    void password
    void submittedEmail
    const now = Date.now()
    await db.ref().update({
      [`accounts/${uid}`]: {
        user_id: uid,
        email,
        access_role: role,
        active: true,
        email_verified: true,
        created_at: now,
        updated_at: now,
        created_by: session.userId,
      },
      [`information/${uid}`]: {
        ...information,
        ...(role === 5
          ? { school_id_number }
          : { employee_number: school_id_number }),
        user_id: uid,
        full_name: fullName,
        full_address: [
          data.street,
          data.barangay,
          data.city,
          data.province,
          data.region,
        ]
          .filter(Boolean)
          .join(", "),
        created_at: now,
        updated_at: now,
      },
      [`school_information/${uid}`]: {
        user_id: uid,
        school_level: role === 5 ? school_level : "",
        grade: role === 5 ? grade : "",
        section: role === 5 ? sectionName : "",
        section_id: role === 5 ? section?.id || "" : "",
        advisory_sections: role === 4 ? envelope.advisory_sections : [],
        created_at: now,
        updated_at: now,
      },
      [indexPath]: uid,
    })
  } catch (error) {
    if (uid)
      await getAdminAuth()
        .deleteUser(uid)
        .catch((cleanup) =>
          console.error("Account provisioning cleanup failed", cleanup)
        )
    await index.transaction(
      (current) => (current === reservation ? null : undefined),
      undefined,
      false
    )
    throw error
  }
}

async function savePerson(
  resource: string,
  body: unknown,
  session: AppSession
) {
  if (body && typeof body === "object" && "registration" in body) {
    await createManagedPerson(resource, body, session)
    return
  }
  const input = personSchema.parse(body)
  if (input.emergency_contact && resource !== "manage-students")
    throw new RequestError("Edit parent contacts in Manage Students.")
  const db = getAdminDatabase()
  const expectedRole =
    resource === "manage-students"
      ? 5
      : resource === "manage-teachers"
        ? 4
        : resource === "manage-staff"
          ? 3
          : resource === "manage-admin"
            ? 2
            : null
  if (expectedRole && input.role !== expectedRole)
    throw new RequestError("This page cannot change access roles.", 403)
  if (
    input.id === session.userId &&
    (!input.active || input.role !== session.role)
  )
    throw new RequestError(
      "You cannot deactivate or change your own access role."
    )
  const catalog = await loadCatalog()
  const school = input.section_id
    ? schoolForSection(catalog, input.section_id)
    : null
  for (const id of input.advisory_sections) schoolForSection(catalog, id)
  if (input.id) {
    const accountRef = db.ref(`accounts/${input.id}`)
    const account = (await accountRef.get()).val()
    if (!account) throw new RequestError("Account not found.", 404)
    if (expectedRole && parseAccessRole(account.access_role) !== expectedRole)
      throw new RequestError("You cannot manage this account here.", 403)
    if (
      input.email.toLowerCase() !== String(account.email).toLowerCase() ||
      input.password
    )
      throw new RequestError(
        "Email and password cannot be changed with this form."
      )
    let accountAllowed = true
    const accountUpdate = await accountRef.transaction(
      (current: { access_role?: unknown } | null) => {
        if (!current) return null
        accountAllowed =
          !expectedRole || parseAccessRole(current.access_role) === expectedRole
        if (!accountAllowed) return
        return {
          ...current,
          active: input.active,
          ...(resource === "access-roles" ? { access_role: input.role } : {}),
          updated_at: Date.now(),
        }
      }
    )
    if (
      !accountUpdate.committed ||
      !accountUpdate.snapshot.exists() ||
      !accountAllowed
    )
      throw new RequestError(
        "The account changed. Reload before editing it.",
        409
      )
    const updates: Record<string, unknown> = {
      [`information/${input.id}/full_name`]: input.name,
      [`school_information/${input.id}/advisory_sections`]:
        input.role === 4 ? input.advisory_sections : [],
    }
    if (input.profile) {
      for (const [key, value] of Object.entries(input.profile))
        updates[`information/${input.id}/${key}`] = value
      updates[`information/${input.id}/full_name`] = [
        input.profile.prefix,
        input.profile.first_name,
        input.profile.middle_name,
        input.profile.last_name,
        input.profile.suffix_name,
      ]
        .filter(Boolean)
        .join(" ")
      updates[`information/${input.id}/full_address`] = [
        input.profile.street,
        input.profile.barangay,
        input.profile.city,
        input.profile.province,
        input.profile.region,
      ]
        .filter(Boolean)
        .join(", ")
    }
    if (input.emergency_contact) {
      for (const [key, value] of Object.entries(input.emergency_contact))
        updates[`information/${input.id}/${key}`] = value
    }
    if (input.role === 5 && school)
      for (const [key, value] of Object.entries(school))
        updates[`school_information/${input.id}/${key}`] = value
    // Session authorization reads active/access_role on every request, including existing cookies.
    await db.ref().update(updates)
    return
  }
  if (!expectedRole || expectedRole === 5)
    throw new RequestError(
      "Students register through the registration form. Assign administrative roles to existing accounts."
    )
  if (!input.password)
    throw new RequestError(
      "Enter an initial password of at least 8 characters."
    )
  const user = await getAdminAuth().createUser({
    email: input.email.toLowerCase(),
    password: input.password,
    displayName: input.name,
    emailVerified: true,
  })
  try {
    await db.ref().update({
      [`accounts/${user.uid}`]: {
        user_id: user.uid,
        email: input.email.toLowerCase(),
        access_role: expectedRole,
        active: input.active,
        email_verified: true,
        created_at: Date.now(),
        updated_at: Date.now(),
        created_by: session.userId,
      },
      [`information/${user.uid}`]: { user_id: user.uid, full_name: input.name },
      [`school_information/${user.uid}`]: {
        user_id: user.uid,
        advisory_sections: expectedRole === 4 ? input.advisory_sections : [],
      },
    })
  } catch (error) {
    await getAdminAuth()
      .deleteUser(user.uid)
      .catch((cleanupError) =>
        console.error("Account provisioning cleanup failed", cleanupError)
      )
    throw error
  }
}

async function saveReport(
  resource: string,
  body: unknown,
  session: AppSession,
  picture?: File
) {
  const db = getAdminDatabase()
  if (resource === "submit-report") {
    const input = reportSchema.parse(body)
    if (!picture || !picture.size)
      throw new RequestError("Upload or capture a picture before submitting.")
    const [catalog, people] = await Promise.all([loadCatalog(), loadPeople()])
    const victim = people.find(
      (p) => p.id === input.victim_id && p.role === 5 && p.active
    )
    const suspect = people.find(
      (p) => p.id === input.suspect_id && p.role === 5 && p.active
    )
    if (!victim || !suspect)
      throw new RequestError(
        "Choose active students for the victim and suspect."
      )
    if (
      input.type === "Other"
        ? !input.other_type
        : !(catalog.incidentTypes ?? []).some(
            (t) => t.active && t.name === input.type
          )
    )
      throw new RequestError(
        "Choose an active incident type or describe Other."
      )
    if (
      !(catalog.locations ?? []).some(
        (l) => l.active && l.name === input.location
      )
    )
      throw new RequestError("Choose an active location.")
    let bytes: Uint8Array | undefined
    let mime: string | undefined
    if (picture) {
      if (picture.size > MAX_PICTURE_BYTES)
        throw new RequestError("Picture must be 5 MB or smaller.")
      bytes = new Uint8Array(await picture.arrayBuffer())
      mime = pictureMime(bytes)
      if (!mime || mime !== picture.type)
        throw new RequestError("Choose a valid JPG, PNG, or WebP picture.")
      if (!process.env.GOOGLE_DRIVE_FOLDER_ID?.trim())
        throw new RequestError(
          "Picture uploads are not configured yet. Contact your administrator.",
          503
        )
    }
    // Submission is limited separately from email verification and never accepts a client-supplied reporter ID.
    const rateRef = db.ref(`report_submission_limits/${session.userId}`)
    const now = Date.now()
    const rate = await rateRef.transaction(
      (value: { count: number; started: number } | null) => {
        if (!value || now - value.started > 3600000)
          return { count: 1, started: now }
        if (value.count >= 10) return
        return { ...value, count: value.count + 1 }
      }
    )
    if (!rate.committed)
      throw new RequestError(
        "Too many reports submitted. Please try again later.",
        429
      )
    const attachment =
      bytes && mime ? await uploadReportPicture(bytes, mime) : undefined
    try {
      await db.ref(`incident_reports/${randomUUID()}`).set({
        ...input,
        ...(attachment ? { picture: attachment } : {}),
        reporter_id: session.userId,
        victim_id: victim.id,
        victim_name: victim.name,
        suspect_id: suspect.id,
        suspect_name: suspect.name,
        type:
          input.type === "Other" ? "Other: " + input.other_type : input.type,
        status: "Pending",
        resolution: "",
        created_at: now,
      })
    } catch (error) {
      if (attachment)
        await driveRequest(
          `drive/v3/files/${encodeURIComponent(attachment.id)}?supportsAllDrives=true`,
          { method: "DELETE" }
        ).catch(() =>
          console.error("Report picture cleanup failed", attachment.id)
        )
      throw error
    }
    return
  }
  const input = reportUpdateSchema.parse(body)
  if (
    input.offense_confirmed &&
    (input.status !== "Resolved" ||
      !input.suspect_id ||
      !input.disciplinary_action)
  )
    throw new RequestError(
      "Confirm an offense only after resolving the case, linking the student, and recording the disciplinary action."
    )
  for (const id of [input.suspect_id, input.victim_id].filter(Boolean)) {
    const account = (await db.ref(`accounts/${id}`).get()).val()
    if (parseAccessRole(account?.access_role) !== 5)
      throw new RequestError("Link cases only to existing student accounts.")
  }
  if (["Under Review", "Resolved"].includes(input.status) && !input.suspect_id)
    throw new RequestError(
      "Identify the involved student before reviewing or resolving the case."
    )
  const result = await db
    .ref(`incident_reports/${input.id}`)
    .transaction((current: Incident | null) => {
      if (!current) return null
      return {
        ...current,
        ...(input.status === "Under Review" && !current.accepted_at
          ? { accepted_at: Date.now() }
          : {}),
        ...(input.suspect_id && input.suspect_id !== current.suspect_id
          ? { suspect_linked_at: Date.now() }
          : {}),
        ...(input.victim_id && input.victim_id !== current.victim_id
          ? { victim_linked_at: Date.now() }
          : {}),
        status: input.status,
        resolution: input.resolution,
        offense_confirmed: input.offense_confirmed,
        disciplinary_action: input.offense_confirmed
          ? input.disciplinary_action
          : "",
        suspect_id: input.suspect_id,
        victim_id: input.victim_id,
        updated_at: Date.now(),
        updated_by: session.userId,
      }
    })
  if (!result.snapshot.exists())
    throw new RequestError("Report not found.", 404)
}

export async function POST(
  request: Request,
  context: { params: Promise<{ resource: string }> }
) {
  try {
    const session = await getCurrentSession()
    if (!session)
      return Response.json({ error: "Please sign in again." }, { status: 401 })
    const { resource } = await context.params
    const permission = Object.hasOwn(permissions, resource)
      ? permissions[resource]
      : undefined
    if (!permission || !canAccess(session.role, permission))
      return Response.json(
        { error: "You do not have permission for this action." },
        { status: 403 }
      )
    if (request.headers.get("origin") !== new URL(request.url).origin)
      return Response.json(
        { error: "Invalid request origin." },
        { status: 403 }
      )
    const multipart =
      resource === "submit-report" &&
      request.headers.get("content-type")?.includes("multipart/form-data")
    if (
      !multipart &&
      !request.headers.get("content-type")?.includes("application/json")
    )
      throw new RequestError("Send a JSON request.")
    let body: unknown
    let picture: File | undefined
    try {
      if (multipart) {
        const limit = MAX_PICTURE_BYTES + 64 * 1024
        if (Number(request.headers.get("content-length")) > limit)
          throw new RequestError("Picture must be 5 MB or smaller.", 413)
        const reader = request.body?.getReader()
        if (!reader) throw new RequestError("Invalid request body.")
        const chunks: Uint8Array[] = []
        let size = 0
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          size += value.byteLength
          if (size > limit) {
            await reader.cancel()
            throw new RequestError("Picture must be 5 MB or smaller.", 413)
          }
          chunks.push(value)
        }
        const form = await new Response(Buffer.concat(chunks), {
          headers: { "Content-Type": request.headers.get("content-type")! },
        }).formData()
        const files = form.getAll("picture")
        if (files.length > 1) throw new RequestError("Attach only one picture.")
        const file = files[0]
        if (file instanceof File && file.size > 0) picture = file
        form.delete("picture")
        body = Object.fromEntries(form.entries())
      } else body = await request.json()
    } catch (error) {
      if (error instanceof RequestError) throw error
      throw new RequestError("Invalid request body.")
    }
    if (resource === "password") {
      const input = z
        .object({ id: recordId, password: z.string().min(8).max(128) })
        .strict()
        .parse(body)
      const account = (
        await getAdminDatabase().ref(`accounts/${input.id}`).get()
      ).val()
      const targetRole = parseAccessRole(account?.access_role)
      if (!targetRole) throw new RequestError("Account not found.", 404)
      if (session.userId !== input.id && session.role !== 1 && targetRole <= 2)
        throw new RequestError(
          "You cannot change this account's password.",
          403
        )
      await getAdminAuth().updateUser(input.id, { password: input.password })
      await getAdminAuth().revokeRefreshTokens(input.id)
    } else if (resource === "profile") {
      const { school: schoolInput, ...input } = profileUpdateSchema.parse(body)
      let schoolUpdate: Record<string, string> | undefined
      if (schoolInput) {
        const catalog = await loadCatalog()
        if (catalog.schoolLevels.length) {
          const school = catalog.schoolLevels.find(
            (item) => item.active && item.name === schoolInput.school_level
          )
          const year = catalog.yearLevels.find(
            (item) =>
              item.active &&
              item.parent_id === school?.id &&
              item.name === schoolInput.grade
          )
          const section = catalog.sections.find(
            (item) =>
              item.active &&
              item.parent_id === year?.id &&
              item.name === schoolInput.section
          )
          if (!section)
            throw new RequestError(
              "Select an active school level, year level and section."
            )
          schoolUpdate = schoolForSection(catalog, section.id)
        } else {
          if (
            !gradesBySchoolLevel[schoolInput.school_level]?.includes(
              schoolInput.grade
            )
          )
            throw new RequestError(
              "Select a valid school level and year level."
            )
          schoolUpdate = { ...schoolInput, section_id: "" }
        }
      }
      const fullName = [
        input.prefix,
        input.first_name,
        input.middle_name,
        input.last_name,
        input.suffix_name,
      ]
        .filter(Boolean)
        .join(" ")
      const fullAddress = [
        input.street,
        input.barangay,
        input.city,
        input.province,
        input.region,
      ]
        .filter(Boolean)
        .join(", ")
      const updates: Record<string, unknown> = {}
      for (const [key, value] of Object.entries({
        ...input,
        full_name: fullName,
        full_address: fullAddress,
        updated_at: Date.now(),
      }))
        updates[`information/${session.userId}/${key}`] = value
      for (const [key, value] of Object.entries(schoolUpdate ?? {}))
        updates[`school_information/${session.userId}/${key}`] = value
      await getAdminDatabase().ref().update(updates)
    } else if (
      [
        "school-levels",
        "year-levels",
        "sections",
        "incident-types",
        "locations",
      ].includes(resource)
    )
      await saveCatalog(resource, body, session)
    else if (
      [
        "manage-students",
        "manage-teachers",
        "manage-staff",
        "manage-admin",
        "access-roles",
      ].includes(resource)
    )
      await savePerson(resource, body, session)
    else if (resource === "offense-policy") {
      const input = offensePolicySchema.parse(body)
      await getAdminDatabase()
        .ref("offense_policy")
        .set({ ...input, updated_at: Date.now(), updated_by: session.userId })
    } else if (["manage-reports", "submit-report"].includes(resource))
      await saveReport(resource, body, session, picture)
    else {
      const input = clearanceSchema.parse(body)
      const db = getAdminDatabase()
      const account = (await db.ref(`accounts/${input.id}`).get()).val()
      if (parseAccessRole(account?.access_role) !== 5)
        throw new RequestError("Student not found.", 404)
      // Removing a manual hold never overrides a pending case: effective clearance is derived from reports.
      await db.ref(`student_clearance/${input.id}`).set({
        hold: input.hold,
        note: input.note,
        updated_by: session.userId,
        updated_at: Date.now(),
      })
    }
    return Response.json({ success: true })
  } catch (error) {
    if (error instanceof z.ZodError)
      return Response.json(
        { error: error.issues[0]?.message || "Check the form fields." },
        { status: 400 }
      )
    if (error instanceof RequestError)
      return Response.json({ error: error.message }, { status: error.status })
    if (error instanceof GoogleDriveError)
      return Response.json({ error: error.message }, { status: 502 })
    if (
      typeof error === "object" &&
      error &&
      "code" in error &&
      error.code === "auth/email-already-exists"
    )
      return Response.json(
        { error: "An account with that email already exists." },
        { status: 409 }
      )
    console.error("Management action failed", error)
    return Response.json(
      { error: "Unable to save changes. Please try again." },
      { status: 500 }
    )
  }
}
