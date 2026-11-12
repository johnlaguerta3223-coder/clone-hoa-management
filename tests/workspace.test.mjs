import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import test from "node:test"
import ts from "typescript"
import * as React from "react"
import { renderToStaticMarkup } from "react-dom/server"

const nativeRequire = createRequire(import.meta.url)
const root = path.resolve(import.meta.dirname, "..")

test("Drive OAuth uploads use the user's token and reject incomplete or expired credentials", async () => {
  const names = [
    "GOOGLE_DRIVE_OAUTH_CLIENT_ID",
    "GOOGLE_DRIVE_OAUTH_CLIENT_SECRET",
    "GOOGLE_DRIVE_OAUTH_REFRESH_TOKEN",
    "GOOGLE_DRIVE_CLIENT_EMAIL",
    "GOOGLE_DRIVE_PRIVATE_KEY",
    "GOOGLE_DRIVE_FOLDER_ID",
  ]
  const previous = Object.fromEntries(
    names.map((name) => [name, process.env[name]])
  )
  const originalFetch = globalThis.fetch
  try {
    for (const name of names) process.env[name] = "fixture-value"
    // Invalid service-account credentials must not be used when OAuth is set.
    let calls = 0
    globalThis.fetch = async (url, init) => {
      calls++
      if (url === "https://oauth2.googleapis.com/token") {
        assert.equal(init.body.get("grant_type"), "refresh_token")
        assert.equal(init.body.get("refresh_token"), "fixture-value")
        assert.equal(init.cache, "no-store")
        return Response.json({ access_token: "user-token" })
      }
      assert.equal(init.headers.get("Authorization"), "Bearer user-token")
      assert.match(url, /upload\/drive\/v3\/files/)
      assert.match(init.body.toString(), /"parents":\["fixture-value"\]/)
      return Response.json({ id: "new-picture" })
    }
    const { uploadReportPicture, driveRequest } = moduleLoader({
      "server-only": {},
    })("lib/google-drive.ts")
    assert.deepEqual(
      await uploadReportPicture(Buffer.from([255, 216, 255]), "image/jpeg"),
      { id: "new-picture", mime_type: "image/jpeg" }
    )
    assert.equal(calls, 2)
    delete process.env.GOOGLE_DRIVE_OAUTH_CLIENT_SECRET
    await assert.rejects(() => driveRequest("drive/v3/files"), /all three/)
    assert.equal(calls, 2)
    process.env.GOOGLE_DRIVE_OAUTH_CLIENT_SECRET = "fixture-value"
    globalThis.fetch = async () =>
      Response.json(
        { error: "invalid_grant", error_description: "private-details" },
        { status: 400 }
      )
    await assert.rejects(
      () => driveRequest("drive/v3/files"),
      /authorization expired or was revoked/
    )
    globalThis.fetch = async (url) =>
      url === "https://oauth2.googleapis.com/token"
        ? Response.json({ access_token: "user-token" })
        : Response.json(
            { error: { errors: [{ reason: "storageQuotaExceeded" }] } },
            { status: 403 }
          )
    await assert.rejects(
      () => driveRequest("drive/v3/files"),
      /connected Google Drive account has no available storage/
    )
  } finally {
    globalThis.fetch = originalFetch
    for (const name of names) {
      if (previous[name] === undefined) delete process.env[name]
      else process.env[name] = previous[name]
    }
  }
})

test("report picture signatures reject disguised files", () => {
  const { pictureMime } = moduleLoader({})("lib/report-picture.ts")
  assert.equal(pictureMime(Buffer.from("<svg onload='alert(1)'>")), undefined)
  assert.equal(pictureMime(Buffer.from([255, 216, 255, 224])), "image/jpeg")
  assert.equal(
    pictureMime(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
    "image/png"
  )
  assert.equal(pictureMime(Buffer.from("RIFF0000WEBP")), "image/webp")
})

test("report pictures require a session and a visible attachment before accessing Drive", async () => {
  let session = null
  let reports = []
  let driveCalls = 0
  const load = moduleLoader({
    "@/lib/session": { getCurrentSession: async () => session },
    "@/lib/workspace-data": { loadWorkspace: async () => ({ reports }) },
    "@/lib/google-drive": {
      driveRequest: async () => {
        driveCalls++
        return new Response("picture")
      },
    },
  })
  const { GET } = load("app/api/reports/[id]/picture/route.ts")
  const get = () =>
    GET(new Request("https://school.example/api/reports/report/picture"), {
      params: Promise.resolve({ id: "report" }),
    })
  assert.equal((await get()).status, 401)
  session = { userId: "student", role: 5 }
  assert.equal((await get()).status, 404)
  reports = [{ id: "report" }]
  assert.equal((await get()).status, 404)
  assert.equal(driveCalls, 0)
  reports = [
    { id: "report", picture: { id: "drive-file", mime_type: "image/png" } },
  ]
  const response = await get()
  assert.equal(response.status, 200)
  assert.equal(response.headers.get("cache-control"), "private, no-store")
  assert.equal(driveCalls, 1)
})

test("proxy redirects verified sessions and clears invalid tokens without caching auth responses", async () => {
  const { NextRequest } = nativeRequire("next/server")
  let verifications = 0
  const load = moduleLoader({
    "@/lib/session-token": {
      SESSION_COOKIE_NAME: "__session",
      getSessionFromToken: async (token) => {
        verifications++
        return token === "valid" ? { userId: "student", role: 5 } : null
      },
    },
  })
  const { proxy, config } = load("proxy.ts")
  async function visit(pathname, token) {
    return proxy(
      new NextRequest(`https://school.test${pathname}`, {
        headers: token ? { cookie: `__session=${token}` } : {},
      })
    )
  }
  for (const path of ["/", "/login", "/register"]) {
    const guest = await visit(path)
    assert.equal(guest.headers.get("location"), null)
  }
  assert.equal(verifications, 0)
  for (const path of ["/", "/login", "/register"]) {
    const signedIn = await visit(path, "valid")
    assert.equal(
      signedIn.headers.get("location"),
      "https://school.test/dashboard"
    )
    assert.equal(signedIn.headers.get("cache-control"), "private, no-store")
  }
  assert.equal(
    (await visit("/dashboard", "valid")).headers.get("location"),
    null
  )
  assert.equal(
    (await visit("/profile")).headers.get("location"),
    "https://school.test/login"
  )
  for (const path of ["/login", "/dashboard"]) {
    const expired = await visit(path, "expired")
    assert.equal(expired.cookies.get("__session")?.value, "")
    assert.match(expired.headers.get("set-cookie"), /Max-Age=0/i)
    assert.equal(
      expired.headers.get("location"),
      path === "/login" ? null : "https://school.test/login"
    )
  }
  const { unstable_doesMiddlewareMatch: unstable_doesProxyMatch } =
    nativeRequire("next/experimental/testing/server")
  const { MODULES } = load("lib/workspace.ts")
  for (const name of [...Object.keys(MODULES), "access-roles", "dashboard"]) {
    assert.equal(
      unstable_doesProxyMatch({ config, nextConfig: {}, url: `/${name}` }),
      true,
      name
    )
  }
  for (const url of [
    "/api/auth/session",
    "/api/auth/register",
    "/logo.jpg",
    "/_next/static/app.js",
  ]) {
    assert.equal(
      unstable_doesProxyMatch({ config, nextConfig: {}, url }),
      false,
      url
    )
  }
})

test("session-token verification rejects revoked tokens and inactive accounts", async () => {
  let active = true
  let checkRevoked
  const load = moduleLoader({
    "server-only": {},
    "@/lib/firebase-admin": {
      getAdminAuth: () => ({
        verifySessionCookie: async (token, revoked) => {
          checkRevoked = revoked
          if (token !== "valid") throw new Error("Invalid session")
          return { uid: "student", email: "student@example.test" }
        },
      }),
      getAdminDatabase: () => ({
        ref: (path) => ({
          get: async () => ({
            val: () =>
              path.startsWith("accounts/")
                ? { active, email_verified: true, access_role: 5 }
                : { full_name: "Student" },
          }),
        }),
      }),
    },
  })
  const { getSessionFromToken } = load("lib/session-token.ts")
  assert.equal(await getSessionFromToken(undefined), null)
  assert.equal(await getSessionFromToken("revoked"), null)
  assert.equal((await getSessionFromToken("valid")).role, 5)
  assert.equal(checkRevoked, true)
  active = false
  assert.equal(await getSessionFromToken("valid"), null)
})

// Exercise the real TypeScript policies and handlers without credentials,
// a Next server, outbound email, or writes to the project's Firebase database.
test("terms are publicly readable but only root can publish versioned agreements", async () => {
  let session = null
  let updates = null
  const terms = { version: "old", title: "Agreement", content: "School terms", published_at: 1 }
  const load = moduleLoader({
    "@/lib/session": { getCurrentSession: async () => session },
    "@/lib/terms-data": { loadTerms: async () => terms },
    "@/lib/firebase-admin": { getAdminDatabase: () => ({ ref: () => ({ update: async (value) => { updates = value } }) }) },
  })
  const route = load("app/api/terms/route.ts")
  const request = (body = { title: "New agreement", content: "Updated terms" }) => new Request("http://localhost/api/terms", { method: "PUT", body: JSON.stringify(body) })
  const publicResponse = await route.GET()
  assert.deepEqual((await publicResponse.json()).terms, terms)
  assert.equal(publicResponse.headers.get("Cache-Control"), "no-store")
  assert.equal((await route.PUT(request())).status, 401)
  for (const role of [2, 3, 4, 5]) {
    session = { role, userId: "other" }
    assert.equal((await route.PUT(request())).status, 403)
  }
  assert.equal(updates, null)
  session = { role: 1, userId: "root" }
  assert.equal((await route.PUT(request({ title: " ", content: " " }))).status, 400)
  const response = await route.PUT(request())
  assert.equal(response.status, 200)
  const published = (await response.json()).terms
  assert.notEqual(published.version, "old")
  assert.deepEqual(updates["terms/current"], published)
  assert.deepEqual(updates[`terms/versions/${published.version}`], { ...published, published_by: "root" })
})

test("registration rejects outdated terms before claiming verification or creating users", async () => {
  const load = moduleLoader({
    "@/lib/registration": {
      registrationSchema: { extend: () => ({ safeParse: () => ({ success: true, data: { email: "student@example.com", school_id_number: "ID001", verification_id: "id", terms_version: "old" } }) }) },
      normalizeEmail: (value) => value,
      normalizeSchoolId: (value) => value,
    },
    "@/lib/terms-data": { loadTerms: async () => ({ version: "new" }) },
    "@/lib/auth-security": {},
    "@/lib/workspace-data": { loadCatalog: () => { throw new Error("Should reject before loading catalog") } },
    "@/lib/firebase-admin": { getAdminDatabase: () => ({ ref: () => ({}) }), getAdminAuth: () => { throw new Error("Must not create a user") } },
  })
  const response = await load("app/api/auth/register/route.ts").POST(new Request("http://localhost/api/auth/register", { method: "POST", body: "{}" }))
  assert.equal(response.status, 412)
})

function moduleLoader(overrides) {
  const loaded = new Map()
  function load(filename) {
    const absolute = path.join(root, filename)
    if (loaded.has(absolute)) return loaded.get(absolute).exports
    const loadedModule = { exports: {} }
    loaded.set(absolute, loadedModule)
    const { outputText } = ts.transpileModule(readFileSync(absolute, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
      },
    })
    const require = (name) => {
      if (Object.hasOwn(overrides, name)) return overrides[name]
      if (name.startsWith("@/") || name.startsWith(".")) {
        const source = name.startsWith("@/")
          ? name.slice(2)
          : path.join(path.dirname(filename), name)
        return load(
          existsSync(path.join(root, `${source}.ts`))
            ? `${source}.ts`
            : `${source}.tsx`
        )
      }
      return nativeRequire(name)
    }
    new Function("require", "module", "exports", outputText)(
      require,
      loadedModule,
      loadedModule.exports
    )
    return loadedModule.exports
  }
  return load
}

function fixture(overrides = {}) {
  const state = {
    accounts: Object.fromEntries(
      [
        ["root", 1],
        ["prefect", 2],
        ["staff", 3],
        ["teacher", 4],
        ["a", 5],
        ["b", 5],
        ["c", 5],
      ].map(([id, role]) => [
        id,
        {
          access_role: role,
          email: `${id}@example.test`,
          active: true,
          email_verified: true,
        },
      ])
    ),
    information: Object.fromEntries(
      ["root", "prefect", "staff", "teacher", "a", "b", "c"].map((id) => [
        id,
        {
          full_name: id,
          school_id_number: id,
          private_contact: "never return this",
        },
      ])
    ),
    school_information: {
      teacher: { advisory_sections: ["section-a"] },
      a: {
        school_level: "Junior",
        grade: "Grade 7",
        section: "Agnes",
        section_id: "section-a",
      },
      b: {
        school_level: "Junior",
        grade: "Grade 8",
        section: "Agnes",
        section_id: "section-b",
      },
      c: { school_level: "Junior", grade: "Grade 7", section: "Agnes" },
    },
    school_catalog: {
 "incident-types": { verbal: {name:"Verbal",parent_id:"",active:true} },
 locations: { classroom: {name:"Classroom",parent_id:"",active:true} },
      "school-levels": {
        junior: {
          name: "Junior",
          parent_id: "",
          active: true,
          updated_by: "root",
        },
      },
      "year-levels": {
        seven: { name: "Grade 7", parent_id: "junior", active: true },
        eight: { name: "Grade 8", parent_id: "junior", active: true },
      },
      sections: {
        "section-a": { name: "Agnes", parent_id: "seven", active: true },
        "section-b": { name: "Agnes", parent_id: "eight", active: true },
      },
    },
    incident_reports: Object.fromEntries(
      ["a", "b"].map((id) => [
        `report-${id}`,
        {
          reporter_id: id,
          victim_id: id,
          victim_name: id,
          suspect_id: id,
          suspect_name: id,
          type: "Verbal",
          occurred_at: "2026-01-01T00:00:00.000Z",
          location: "Classroom",
          description: `Private description ${id}`,
          status: "Pending",
          resolution: "",
          created_at: 1,
          updated_by: "root",
        },
      ])
    ),
    student_clearance: {},
  }
  let session = null
  let mutations = 0
  const passwordUpdates = []
  const revokedUsers = []
  let authCreates = 0
  const get = (key) =>
    key
      .split("/")
      .filter(Boolean)
      .reduce((value, part) => value?.[part], state) ?? null
  const set = (key, value) => {
    const parts = key.split("/")
    const leaf = parts.pop()
    const parent = parts.reduce((value, part) => (value[part] ??= {}), state)
    parent[leaf] = structuredClone(value)
    mutations++
  }
  const snapshot = (value) => ({
    val: () => structuredClone(value),
    exists: () => value !== null,
  })
  const db = {
    ref(key = "") {
      return {
        get: async () => snapshot(get(key)),
        set: async (value) => set(key, value),
        update: async (updates) => {
          for (const [child, value] of Object.entries(updates))
            set([key, child].filter(Boolean).join("/"), value)
        },
        transaction: async (handler) => {
          // RTDB can first call the updater with null even for an existing value.
          const original = get(key)
          let proposal = handler(null)
          if (proposal !== undefined && original !== null)
            proposal = handler(structuredClone(original))
          if (proposal === undefined)
            return { committed: false, snapshot: snapshot(original) }
          set(key, proposal)
          return { committed: true, snapshot: snapshot(proposal) }
        },
      }
    },
  }
  const load = moduleLoader({
    "server-only": {},
    react: { ...React, cache: (fn) => fn },
    "next/navigation": {
      useRouter: () => ({ refresh() {}, replace() {} }),
      usePathname: () => "/dashboard",
    },
    "@/services/auth-service": { signOutStudent: async () => {} },
    "@/lib/firebase-admin": {
      getAdminDatabase: () => db,
      getAdminAuth: () => ({
        createUser: async () => {
          authCreates++
          return { uid: "new-person" }
        },
        deleteUser: async () => {},
        updateUser: async (id, input) => { passwordUpdates.push([id, input]) },
        revokeRefreshTokens: async (id) => { revokedUsers.push(id) },
      }),
    },
    "@/lib/session": { getCurrentSession: async () => session },
    ...overrides,
  })
  const user = (id, role) => ({
    userId: id,
    name: id,
    email: `${id}@example.test`,
    role,
  })
  return {
    state,
    load,
    user,
    mutations: () => mutations,
    authCreates: () => authCreates,
    passwordUpdates,
    revokedUsers,
    async notifications(id, role, ids, origin = "https://school.example") {
      session = id ? user(id, role) : null
      const route = load("app/api/notifications/route.ts")
      return ids === undefined ? route.GET() : route.PATCH(new Request("https://school.example/api/notifications", {
        method: "PATCH",
        headers: { origin, "content-type": "application/json" },
        body: JSON.stringify({ ids }),
      }))
    },
    async parentPost(id, role, body, origin = "https://school.example") {
      session = id ? user(id, role) : null
      return load("app/api/parent-messages/route.ts").POST(
        new Request("https://school.example/api/parent-messages", {
          method: "POST",
          headers: { origin, "content-type": "application/json" },
          body: JSON.stringify(body),
        })
      )
    },
    async post(id, role, resource, body, origin = "https://school.example") {
      session = id ? user(id, role) : null
      const request = new Request(
        `https://school.example/api/management/${resource}`,
        {
          method: "POST",
          headers:
            body instanceof FormData
              ? { origin }
              : { origin, "content-type": "application/json" },
          body: body instanceof FormData ? body : JSON.stringify(body),
        }
      )
      return load("app/api/management/[resource]/route.ts").POST(request, {
        params: Promise.resolve({ resource }),
      })
    },
  }
}

test("notifications enforce each access role and do not disclose report details", async () => {
  const f = fixture()
  f.state.accounts.a.created_at = 5
  f.state.school_catalog.sections["section-a"].created_at = 6
  f.state.terms = { versions: { v1: { title: "Agreement", published_at: 7 } } }
  f.state.student_clearance.a = { updated_at: 8 }
  f.state.parent_messages = { m1: { created_at: 9 } }
  assert.equal((await f.notifications(null, 1)).status, 401)
  const root = await (await f.notifications("root", 1)).json()
  assert.equal(root.notifications.length, 7)
  for (const [id, role] of [["prefect", 2], ["staff", 3]]) {
    const response = await f.notifications(id, role)
    assert.equal(response.headers.get("cache-control"), "private, no-store")
    const { notifications } = await response.json()
    assert.equal(notifications.length, 2)
    assert.ok(notifications.every((item) => item.title === "New report"))
    assert.ok(!JSON.stringify(notifications).includes("Private description"))
  }
  const teacher = await (await f.notifications("teacher", 4)).json()
  assert.deepEqual(teacher.notifications.map((item) => item.id), ["report:report-a:advisory"])
  const student = await (await f.notifications("a", 5)).json()
  assert.deepEqual(student.notifications.map((item) => item.id), ["report:report-a:involved"])
  assert.ok(!JSON.stringify(student).includes("report-b"))
})

test("advisory notifications include submitted reports and never match another class by name", async () => {
  const f = fixture()
  f.state.incident_reports["report-a"].victim_id = ""
  f.state.incident_reports["report-a"].suspect_id = ""
  const { notifications } = await (await f.notifications("teacher", 4)).json()
  assert.equal(notifications.length, 1)
  assert.match(notifications[0].message, /submitted/)
  const workspace = await f.load("lib/workspace-data.ts").loadWorkspace(f.user("teacher", 4))
  assert.deepEqual(workspace.reports.map((report) => report.id), ["report-a"])
  f.state.school_information.teacher.advisory_sections = []
  assert.deepEqual((await (await f.notifications("teacher", 4)).json()).notifications, [])
})

test("notification read status persists per user and rejects hidden IDs and cross-origin writes", async () => {
  const f = fixture()
  const id = "report:report-a:new"
  assert.equal((await f.notifications("prefect", 2, [id])).status, 200)
  assert.equal((await (await f.notifications("prefect", 2)).json()).notifications.find((item) => item.id === id).read, true)
  assert.equal((await (await f.notifications("staff", 3)).json()).notifications.find((item) => item.id === id).read, false)
  const writes = f.mutations()
  assert.equal((await f.notifications("a", 5, ["report:report-b:involved"])).status, 403)
  assert.equal((await f.notifications("prefect", 2, [id], "https://other.example")).status, 403)
  assert.equal((await f.notifications(null, 1, [id])).status, 401)
  assert.equal((await f.notifications("a", 5, ["../../accounts"])).status, 403)
  assert.equal(f.mutations(), writes)
})

test("acceptance and student linking produce notifications that survive later report updates", async () => {
  const f = fixture()
  const input = { id: "report-a", status: "Under Review", suspect_id: "b", victim_id: "a", resolution: "Review in progress." }
  assert.equal((await f.post("prefect", 2, "manage-reports", input)).status, 200)
  const acceptedAt = f.state.incident_reports["report-a"].accepted_at
  assert.ok(acceptedAt > 1)
  assert.ok(f.state.incident_reports["report-a"].suspect_linked_at > 1)
  const submitted = (await (await f.notifications("a", 5)).json()).notifications
  assert.ok(submitted.some((item) => item.id === "report:report-a:accepted"))
  const involved = (await (await f.notifications("b", 5)).json()).notifications
  assert.ok(involved.some((item) => item.id === "report:report-a:involved" && item.createdAt > 1))
  assert.ok(!involved.some((item) => item.id === "report:report-a:accepted"))
  assert.equal((await f.post("prefect", 2, "manage-reports", { ...input, status: "Resolved", resolution: "Case resolved." })).status, 200)
  assert.equal(f.state.incident_reports["report-a"].accepted_at, acceptedAt)
  assert.ok((await (await f.notifications("a", 5)).json()).notifications.some((item) => item.id === "report:report-a:accepted"))
})

test("new catalog records notify root once and edits preserve their creation time", async () => {
  const f = fixture()
  const input = { name: "Senior", parent_id: "", active: true }
  assert.equal((await f.post("root", 1, "school-levels", input)).status, 200)
  const [id, record] = Object.entries(f.state.school_catalog["school-levels"]).find(([key]) => key !== "junior")
  assert.ok(record.created_at > 0)
  assert.equal((await f.post("root", 1, "school-levels", { ...input, id, name: "Senior High" })).status, 200)
  assert.equal(f.state.school_catalog["school-levels"][id].created_at, record.created_at)
  const items = (await (await f.notifications("root", 1)).json()).notifications
  assert.equal(items.filter((item) => item.id === `catalog:school-levels:${id}`).length, 1)
})

test("parent messaging authorizes staff roles, fixes recipients to saved contacts, and limits repeat sends", async () => {
  const sent = []
  const f = fixture({
    "@/lib/mail": {
      sendParentEmail: async (...args) => sent.push(["email", ...args]),
    },
    "@/lib/parent-messaging": {
      normalizePhilippineMobile: (value) => {
        if (value !== "09171234567") throw new Error("invalid")
        return "639171234567"
      },
      sendParentSms: async (...args) => {
        sent.push(["sms", ...args])
        return "fixture-message"
      },
    },
  })
  f.state.information.a.mother_email = "mother@example.test"
  f.state.information.a.father_email = "father@example.test"
  f.state.information.a.mother_phone_number = "09171234567"
  const body = {
    student_id: "a",
    channel: "email",
    subject: "School update",
    message: "Please contact the school.",
  }
  assert.equal((await f.parentPost(null, 5, body)).status, 401)
  for (const [id, role] of [
    ["a", 5],
    ["teacher", 4],
    ["staff", 3],
  ])
    assert.equal((await f.parentPost(id, role, body)).status, 403)
  assert.equal(
    (await f.parentPost("root", 1, body, "https://foreign.example")).status,
    403
  )
  assert.equal(
    (
      await f.parentPost("root", 1, {
        ...body,
        recipient: "other@example.test",
      })
    ).status,
    400
  )
  assert.equal(
    (await f.parentPost("root", 1, { ...body, student_id: "teacher" })).status,
    404
  )
  assert.equal(
    (await f.parentPost("root", 1, { ...body, student_id: "b" })).status,
    400
  )
  assert.equal(sent.length, 0)
  assert.equal((await f.parentPost("prefect", 2, body)).status, 200)
  assert.deepEqual(sent[0], [
    "email",
    "mother@example.test",
    "School update",
    "Please contact the school.",
  ])
  assert.equal((await f.parentPost("root", 1, body)).status, 429)
  assert.equal(sent.length, 1)
  const sms = { ...body, channel: "sms" }
  assert.equal(
    (await f.parentPost("root", 1, { ...sms, message: "a".repeat(1001) }))
      .status,
    400
  )
  const results = await Promise.all([
    f.parentPost("root", 1, sms),
    f.parentPost("root", 1, sms),
  ])
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 429])
  assert.deepEqual(sent[1], [
    "sms",
    "639171234567",
    "Please contact the school.",
  ])
  assert.equal(
    Object.values(f.state.parent_messages).filter(
      (m) => m.status === "accepted"
    ).length,
    2
  )
})

test("provider failure is reported as unconfirmed without leaking provider secrets", async () => {
  const f = fixture({
    "@/lib/mail": {
      sendParentEmail: async () => {
        throw new Error("private-provider-token")
      },
    },
  })
  f.state.information.a.mother_email = "mother@example.test"
  const response = await f.parentPost("root", 1, {
    student_id: "a",
    channel: "email",
    message: "School update",
  })
  assert.equal(response.status, 502)
  assert.doesNotMatch(await response.text(), /private-provider-token/)
  assert.equal(Object.values(f.state.parent_messages)[0].status, "unconfirmed")
})

test("optional parent emails persist through student edits and stay out of other roles' workspace data", async () => {
  const f = fixture()
  const { emergencyContactSchema } = f.load("lib/emergency-contact.ts")
  assert.equal(emergencyContactSchema.parse({}).mother_email, "")
  assert.equal(
    emergencyContactSchema.safeParse({ father_email: "invalid" }).success,
    false
  )
  const contact = emergencyContactSchema.parse({
    mother_email: "mother@example.test",
    father_email: "father@example.test",
    mother_phone_number: "09171234567",
  })
  const result = await f.post("prefect", 2, "manage-students", {
    id: "a",
    name: "Student A",
    email: "a@example.test",
    role: 5,
    active: true,
    emergency_contact: contact,
  })
  assert.equal(result.status, 200)
  assert.equal(f.state.information.a.mother_email, "mother@example.test")
  assert.equal(f.state.information.a.father_email, "father@example.test")
  const { loadWorkspace } = f.load("lib/workspace-data.ts")
  assert.equal(
    (await loadWorkspace(f.user("prefect", 2))).people.find((p) => p.id === "a")
      .emergencyContact.mother_email,
    "mother@example.test"
  )
  for (const [id, role] of [
    ["a", 5],
    ["teacher", 4],
    ["staff", 3],
  ]) {
    const data = await loadWorkspace(f.user(id, role))
    assert.ok(data.people.every((p) => !p.emergencyContact))
    assert.doesNotMatch(
      JSON.stringify(data),
      /mother@example.test|father@example.test/
    )
  }
})

test("IPROG uses normalized mother number and treats HTTP 200 provider rejection as failure", async () => {
  const originalFetch = globalThis.fetch
  const previous = process.env.IPROG_SMS_API_TOKEN
  try {
    process.env.IPROG_SMS_API_TOKEN = "fixture-token"
    const { sendParentSms, normalizePhilippineMobile } = moduleLoader({
      "server-only": {},
    })("lib/parent-messaging.ts")
    assert.equal(normalizePhilippineMobile("+63 917-123-4567"), "639171234567")
    assert.throws(
      () => normalizePhilippineMobile("07674021182"),
      /Philippine mobile/
    )
    globalThis.fetch = async (url, init) => {
      assert.equal(url, "https://www.iprogsms.com/api/v1/sms_messages")
      assert.deepEqual(JSON.parse(init.body), {
        api_token: "fixture-token",
        phone_number: "639171234567",
        message: "School update",
      })
      return Response.json({ status: 200, message_id: "fixture-message" })
    }
    assert.equal(
      await sendParentSms("09171234567", "School update"),
      "fixture-message"
    )
    globalThis.fetch = async () =>
      Response.json({ status: 400, message: "private-provider-details" })
    await assert.rejects(
      () => sendParentSms("09171234567", "School update"),
      /did not confirm/
    )
  } finally {
    globalThis.fetch = originalFetch
    if (previous === undefined) delete process.env.IPROG_SMS_API_TOKEN
    else process.env.IPROG_SMS_API_TOKEN = previous
  }
})

test("root has all permissions; prefect has operational management but no system access", () => {
  const { load } = fixture()
  const { PAGE_ACCESS, canAccess } = load("lib/access-control.ts")
  const { navigationFor } = load("lib/workspace.ts")
  for (const permission of Object.keys(PAGE_ACCESS))
    assert.equal(canAccess(1, permission), true)
  assert.deepEqual(
    navigationFor(2)
      .filter((item) => item.group === "Workspace")
      .map((item) => item.permission),
    [
      "manageReports",
      "manageStudents",
      "manageTeachers",
      "manageStaff",
      "manageClearance",
    ]
  )
  for (const role of [2, 3, 4, 5]) {
    assert.equal(canAccess(role, "manageSystem"), false)
    assert.equal(
      navigationFor(role).some((item) => item.group === "Manage System"),
      false
    )
    assert.equal(canAccess(role, "manageAccessRoles"), false)
  }
  assert.equal(canAccess(3, "manageClearance"), true)
  assert.equal(canAccess(4, "manageReports"), false)
  assert.equal(canAccess(5, "manageStudents"), false)
})

test("student data contains only their account, submitted reports and clearance", async () => {
  const f = fixture()
  const data = await f
    .load("lib/workspace-data.ts")
    .loadWorkspace(f.user("a", 5))
  assert.deepEqual(
    data.people.map((p) => p.id),
    ["a"]
  )
  assert.deepEqual(
    data.reports.map((p) => p.id),
    ["report-a"]
  )
  assert.deepEqual(
    data.records.map((p) => p.id),
    ["a"]
  )
  assert.equal(JSON.stringify(data).includes("never return this"), false)
  assert.equal(JSON.stringify(data).includes("updated_by"), false)
})

test("teachers see assigned sections, including full-hierarchy legacy assignments", async () => {
  const f = fixture()
  const { loadWorkspace } = f.load("lib/workspace-data.ts")
  const data = await loadWorkspace(f.user("teacher", 4))
  assert.deepEqual(
    data.people.map((p) => p.id),
    ["a", "c"]
  )
  assert.deepEqual(
    data.reports.map((p) => p.id),
    ["report-a"]
  )
  f.state.school_information.teacher.advisory_sections = []
  const unassigned = await loadWorkspace(f.user("teacher", 4))
  assert.equal(
    unassigned.people.length +
      unassigned.reports.length +
      unassigned.records.length,
    0
  )
})

test("staff receive case summaries without private narratives and victim identities", async () => {
  const f = fixture()
  const data = await f
    .load("lib/workspace-data.ts")
    .loadWorkspace(f.user("staff", 3))
  assert.equal(data.records.length, 3)
  assert.equal(data.reports.length, 2)
  for (const report of data.reports)
    for (const field of [
      "description",
      "reporter_id",
      "victim_id",
      "victim_name",
      "resolution",
      "location",
    ])
      assert.equal(report[field], "")
})

test("unauthenticated, cross-origin and unauthorized actions cause no mutations", async () => {
  const f = fixture()
  assert.equal((await f.post(null, null, "school-levels", {})).status, 401)
  for (const role of [2, 3, 4, 5])
    assert.equal((await f.post("a", role, "school-levels", {})).status, 403)
  assert.equal(
    (await f.post("root", 1, "school-levels", {}, "https://attacker.example"))
      .status,
    403
  )
  assert.equal((await f.post("root", 1, "constructor", {})).status, 403)
  assert.equal(f.mutations(), 0)
})

test("prefect cannot escalate roles, edit root through staff management, or access role administration", async () => {
  const f = fixture()
  const input = {
    id: "staff",
    name: "staff",
    email: "staff@example.test",
    role: 1,
    active: true,
  }
  assert.equal((await f.post("prefect", 2, "manage-staff", input)).status, 403)
  assert.equal(
    (
      await f.post("prefect", 2, "manage-staff", {
        ...input,
        id: "root",
        role: 3,
      })
    ).status,
    403
  )
  assert.equal((await f.post("prefect", 2, "access-roles", input)).status, 403)
  assert.equal(f.mutations(), 0)
})

test("root can assign existing account roles but cannot demote or deactivate themselves", async () => {
  const f = fixture()
  const input = {
    id: "root",
    name: "root",
    email: "root@example.test",
    role: 2,
    active: true,
  }
  assert.equal((await f.post("root", 1, "access-roles", input)).status, 400)
  assert.equal(
    (
      await f.post("root", 1, "access-roles", {
        ...input,
        role: 1,
        active: false,
      })
    ).status,
    400
  )
  assert.equal(
    (
      await f.post("root", 1, "access-roles", {
        ...input,
        id: "staff",
        email: "staff@example.test",
      })
    ).status,
    200
  )
  assert.equal(f.state.accounts.staff.access_role, 2)
})

test("catalog enforces hierarchy, duplicate names and archive constraints with cold cache", async () => {
  const f = fixture()
  assert.equal(
    (
      await f.post("root", 1, "school-levels", {
        id: "junior",
        name: "Junior",
        active: false,
      })
    ).status,
    409
  )
  assert.equal(
    (
      await f.post("root", 1, "year-levels", {
        name: "Grade 7",
        parent_id: "junior",
      })
    ).status,
    409
  )
  assert.equal(
    (
      await f.post("root", 1, "sections", {
        name: "Invalid",
        parent_id: "missing",
      })
    ).status,
    409
  )
  assert.equal(
    (
      await f.post("root", 1, "sections", {
        name: "New section",
        parent_id: "seven",
      })
    ).status,
    200
  )
  assert.equal(
    Object.values(f.state.school_catalog.sections).some(
      (s) => s.name === "New section"
    ),
    true
  )
})

test("prefect provisions teachers but cannot create students or administrative users", async () => {
  const f = fixture()
  const input = {
    name: "New teacher",
    email: "new@example.test",
    password: "fixture-password",
    role: 4,
    active: true,
    advisory_sections: ["section-a"],
  }
  assert.equal(
    (await f.post("prefect", 2, "manage-teachers", input)).status,
    200
  )
  assert.equal(f.state.accounts["new-person"].access_role, 4)
  assert.deepEqual(f.state.school_information["new-person"].advisory_sections, [
    "section-a",
  ])
  assert.equal(
    (await f.post("prefect", 2, "manage-students", { ...input, role: 5 }))
      .status,
    400
  )
  assert.equal(f.authCreates(), 1)
})

test("multipart report saves its uploaded picture and rejects invalid images", async () => {
  const previous = process.env.GOOGLE_DRIVE_FOLDER_ID
  process.env.GOOGLE_DRIVE_FOLDER_ID = "fixture-folder"
  let uploads = 0
  const f = fixture({
    "@/lib/google-drive": {
      uploadReportPicture: async (bytes, mime) => {
        uploads++
        assert.equal(mime, "image/png")
        assert.equal(bytes[0], 137)
        return { id: "fixture-drive-file", mime_type: mime }
      },
    },
  })
  const form = (bytes, mime = "image/png") => {
    const data = new FormData()
    for (const [key, value] of Object.entries({
      victim_id: "a",
      suspect_id: "b",
      type: "Verbal",
      occurred_at: "2026-01-01T00:00:00.000Z",
      location: "Classroom",
      description: "A fixture incident with a picture.",
    }))
      data.set(key, value)
    data.set("picture", new Blob([bytes], { type: mime }), "test.png")
    return data
  }
  try {
    const png = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=",
      "base64"
    )
    assert.equal((await f.post("a", 5, "submit-report", form(png))).status, 200)
    const saved = Object.values(f.state.incident_reports).find(
      (report) => report.picture?.id === "fixture-drive-file"
    )
    assert.equal(saved.reporter_id, "a")
    assert.equal(saved.status, "Pending")
    assert.equal(saved.picture.mime_type, "image/png")
    assert.equal(
      (await f.post("a", 5, "submit-report", form(Buffer.from("not an image"))))
        .status,
      400
    )
    assert.equal(
      (await f.post("a", 5, "submit-report", form(png, "image/jpeg"))).status,
      400
    )
    assert.equal(
      (
        await f.post(
          "a",
          5,
          "submit-report",
          form(Buffer.alloc(5 * 1024 * 1024 + 1))
        )
      ).status,
      400
    )
    assert.equal(uploads, 1)
  } finally {
    if (previous === undefined) delete process.env.GOOGLE_DRIVE_FOLDER_ID
    else process.env.GOOGLE_DRIVE_FOLDER_ID = previous
  }
})

test("student report identity and status are server-owned; submissions are rate-limited", async () => {
  const f = fixture({"@/lib/google-drive": {uploadReportPicture: async () => ({id:"test-picture",mime_type:"image/png"})}})
  const input = {
    victim_id: "a",
    suspect_id: "b",
    type: "Verbal",
    occurred_at: "2026-01-01T00:00:00.000Z",
    location: "Classroom",
    description: "A fixture incident description.",
  }
  assert.equal(
    (await f.post("a", 5, "submit-report", { ...input, reporter_id: "b" }))
      .status,
    400
  )
  assert.equal(
    (await f.post("a", 5, "submit-report", { ...input, status: "Resolved" }))
      .status,
    400
  )
 assert.equal((await f.post("a", 5, "submit-report", input)).status, 400)
 const previous=process.env.GOOGLE_DRIVE_FOLDER_ID
 process.env.GOOGLE_DRIVE_FOLDER_ID="fixture-folder"
 const form=()=>{const data=new FormData();for(const [k,v] of Object.entries(input))data.set(k,v);data.set("picture",new Blob([new Uint8Array([137,80,78,71,13,10,26,10])],{type:"image/png"}),"test.png");return data}
 try {
 for(let n=0;n<10;n++) assert.equal((await f.post("a",5,"submit-report",form())).status,200)
 assert.equal((await f.post("a",5,"submit-report",form())).status,429)
 } finally {if(previous===undefined)delete process.env.GOOGLE_DRIVE_FOLDER_ID;else process.env.GOOGLE_DRIVE_FOLDER_ID=previous}
  const reports = Object.entries(f.state.incident_reports).filter(
    ([id]) => !id.startsWith("report-")
  )
  assert.equal(reports.length, 10)
  for (const [, report] of reports) {
    assert.equal(report.reporter_id, "a")
    assert.equal(report.status, "Pending")
    assert.equal(report.suspect_id, "b")
  }
})

test("only prefect/root review reports and linked open cases prevent clearance", async () => {
  const f = fixture()
  const input = {
    id: "report-a",
    status: "Under Review",
    suspect_id: "a",
    victim_id: "a",
    resolution: "Review in progress.",
  }
  for (const [id, role] of [
    ["staff", 3],
    ["teacher", 4],
    ["a", 5],
  ])
    assert.equal((await f.post(id, role, "manage-reports", input)).status, 403)
  assert.equal(
    (
      await f.post("prefect", 2, "manage-reports", {
        ...input,
        suspect_id: "root",
      })
    ).status,
    400
  )
  assert.equal(
    (await f.post("prefect", 2, "manage-reports", input)).status,
    200
  )
  assert.equal(
    (
      await f.post("staff", 3, "manage-clearance", {
        id: "a",
        hold: false,
        note: "Manual hold removed",
      })
    ).status,
    200
  )
  const { loadWorkspace } = f.load("lib/workspace-data.ts")
  assert.equal(
    (await loadWorkspace(f.user("a", 5))).records[0].clearance,
    "On Hold"
  )
  assert.equal(
    (
      await f.post("prefect", 2, "manage-reports", {
        ...input,
        status: "Resolved",
        resolution: "",
      })
    ).status,
    400
  )
  assert.equal(
    (
      await f.post("prefect", 2, "manage-reports", {
        ...input,
        status: "Resolved",
        resolution: "The case has been resolved.",
      })
    ).status,
    200
  )
  assert.equal(
    (await loadWorkspace(f.user("a", 5))).records[0].clearance,
    "Cleared"
  )
  assert.equal(f.state.incident_reports["report-a"].reporter_id, "a")
})

test("public school options contain only active hierarchies and no audit identities", async () => {
  const f = fixture()
  f.state.school_catalog["year-levels"].eight.active = false
  const response = await f.load("app/api/school-options/route.ts").GET()
  const body = await response.json()
  assert.equal(body.managed, true)
  assert.deepEqual(
    body.catalog.sections.map((s) => s.id),
    ["section-a"]
  )
  assert.equal(JSON.stringify(body).includes("updated_by"), false)
})

test("every workspace view server-renders with fixtures without a live backend", async () => {
  const f = fixture({"@/components/workspace/record-dialog": {RecordDialog: ({children}) => React.createElement("div", null, children)}, "@/components/workspace/record-sheet": {RecordSheet: ({children}) => React.createElement("div", {"data-testid":"record-sheet"}, children)}})
  const { MODULES } = f.load("lib/workspace.ts")
  const data = await f
    .load("lib/workspace-data.ts")
    .loadWorkspace(f.user("root", 1))
  for (const moduleName of [...Object.keys(MODULES), "access-roles"]) {
    if (moduleName === "offense-policy") {
 const {PolicyEditor}=f.load("app/(workspace)/offense-policy/client.tsx")
 const policy=await f.load("lib/offense-policy-data.ts").loadOffensePolicy()
 const markup=renderToStaticMarkup(React.createElement(PolicyEditor,{policy}))
 assert.ok(markup.includes("Save offense policy"));assert.equal((markup.match(/name="action"/g)||[]).length,4)
 continue
 }
    if (moduleName === "terms-and-conditions") {
      const { TermsEditor } = f.load("app/(workspace)/terms-and-conditions/client.tsx")
      const markup = renderToStaticMarkup(React.createElement(TermsEditor, { initialTerms: null }))
      assert.ok(markup.includes("Publish agreement"))
      assert.ok(markup.includes("<textarea"))
      continue
    }
    const { PageClient } = f.load(`app/(workspace)/${moduleName}/client.tsx`)
    const markup = renderToStaticMarkup(
      React.createElement(PageClient, {
        data,
        ...(moduleName === "profile"
          ? {
              profile: await f.load("lib/profile-data.ts").loadProfile("root"),
              catalog: data.catalog,
              email: "root@example.test",
              today: "2026-09-10",
            }
          : {}),
        students: data.people.filter(p=>p.role===5),
 incidentTypes: data.catalog.incidentTypes,
 locations: data.catalog.locations,
        role: 1,
        userName: "Root",
      })
    )
    assert.ok(markup.includes("<section"), moduleName)
    if (!["submit-report", "profile"].includes(moduleName)) {
      assert.ok(markup.includes("<table"), `${moduleName} has a data table`)
      assert.ok(
        markup.includes("Open actions for"),
        `${moduleName} has row actions`
      )
    }
    if (moduleName === "profile") {
      assert.ok(!markup.includes("<table"))
      assert.ok(markup.includes("root@example.test"))
      assert.ok(markup.includes("Personal details"))
      assert.ok(markup.includes("Emergency contact"))
    }
    if (moduleName === "submit-report") {
 assert.ok(markup.includes("Pending reports"));assert.ok(markup.includes("Submit report"));assert.ok(markup.includes("<table"));assert.ok(!markup.includes("record-sheet"))
 }
  }
})

test("inset sidebar renders role-appropriate links for all five roles", () => {
  const f = fixture()
  const { AppSidebar } = f.load("components/app-sidebar.tsx")
  const { SidebarProvider } = f.load("components/ui/sidebar.tsx")
  const { TooltipProvider } = f.load("components/ui/tooltip.tsx")
  for (const role of [1, 2, 3, 4, 5]) {
    const markup = renderToStaticMarkup(
      React.createElement(
        TooltipProvider,
        null,
        React.createElement(SidebarProvider, null, React.createElement(AppSidebar, {
          accessRole: role,
          userName: "Fixture user",
        }))
      )
    )
    assert.ok(markup.includes('data-variant="inset"'))
    assert.equal(markup.includes('href="/school-levels"'), role === 1)
    assert.equal(markup.includes('href="/terms-and-conditions"'), role === 1)
    assert.equal(markup.includes('href="/manage-staff"'), role <= 2)
    assert.equal(markup.includes('href="/advisory-class"'), role === 4)
    assert.equal(markup.includes('href="/my-reports"'), role === 5)
  }
})

test("profile edits update only the signed-in user's personal fields", async () => {
  const f = fixture()
  const { profileFields } = f.load("lib/profile.ts")
  const input = Object.fromEntries(
    profileFields.map((field) => [field.key, ""])
  )
  Object.assign(input, {
    first_name: "Anne",
    last_name: "Student",
    mobile_number: "+639123456789",
    birthday: "2010-01-15",
    city: "Caloocan",
    street: "Main Street",
  })
  const other = structuredClone(f.state.information.b)
  const school = structuredClone(f.state.school_information.a)
  const account = structuredClone(f.state.accounts.a)
  assert.equal((await f.post("a", 5, "profile", input)).status, 200)
  assert.equal(f.state.information.a.full_name, "Anne Student")
  assert.equal(f.state.information.a.full_address, "Main Street, Caloocan")
  assert.equal(f.state.information.a.school_id_number, "a")
  assert.deepEqual(f.state.information.b, other)
  assert.deepEqual(f.state.school_information.a, school)
  assert.deepEqual(f.state.accounts.a, account)
  for (const extra of [
    { id: "b" },
    { role: 1 },
    { email: "new@example.test" },
    { section_id: "section-b" },
  ]) {
    assert.equal(
      (await f.post("a", 5, "profile", { ...input, ...extra })).status,
      400
    )
  }
  assert.equal(
    (await f.post("a", 5, "profile", { ...input, birthday: "2010-02-31" }))
      .status,
    400
  )
  assert.equal((await f.post(null, 5, "profile", input)).status, 401)
  assert.equal(
    (await f.post("a", 5, "profile", input, "https://other.test")).status,
    403
  )
  const profile = await f.load("lib/profile-data.ts").loadProfile("a")
  assert.equal(profile.full_name, "Anne Student")
  assert.equal(profile.mobile_number, "+639123456789")
  assert.equal("private_contact" in profile, false)
  const catalog = await f.load("lib/workspace-data.ts").loadCatalog()
  const selectedSection = catalog.sections.find((item) => item.id === "section-b")
  const selectedYear = catalog.yearLevels.find((item) => item.id === selectedSection.parent_id)
  const selectedSchool = catalog.schoolLevels.find((item) => item.id === selectedYear.parent_id)
  const schoolInput = { school_level: selectedSchool.name, grade: selectedYear.name, section: selectedSection.name }
  const otherSchool = structuredClone(f.state.school_information.b)
  assert.equal((await f.post("a", 5, "profile", { ...input, school: schoolInput })).status, 200)
  assert.equal(f.state.school_information.a.section_id, "section-b")
  assert.equal((await f.load("lib/profile-data.ts").loadProfile("a")).section, selectedSection.name)
  assert.deepEqual(f.state.school_information.b, otherSchool)
  const beforeInvalid = structuredClone(f.state)
  assert.equal((await f.post("a", 5, "profile", { ...input, first_name: "Must not save", school: { ...schoolInput, grade: "Missing year" } })).status, 400)
  assert.deepEqual(f.state, beforeInvalid)
})

test("dashboard totals exclude root and match complete section hierarchies", async () => {
  const f = fixture()
  const { loadPeople, loadCatalog } = f.load("lib/workspace-data.ts")
  const people = await loadPeople()
  const catalog = await loadCatalog()
  const { summarizePeople } = f.load("lib/dashboard-summary.ts")
  const summary = summarizePeople(people, catalog)
  assert.equal(summary.students, 3)
  assert.equal(summary.admins, 1)
  assert.equal(summary.staff, 1)
  assert.equal(
    summary.sections.find((section) => section.id === "section-a").count,
    2
  )
  assert.equal(
    summary.sections.find((section) => section.id === "section-b").count,
    1
  )
  const unassigned = {
    ...people.find((person) => person.id === "a"),
    id: "unassigned",
    sectionId: "",
    schoolLevel: "",
    yearLevel: "",
    section: "",
  }
  assert.equal(
    summarizePeople([unassigned], catalog).sections.find(
      (section) => section.id === "unassigned"
    ).count,
    1
  )
})

test("managed registration creates verified accounts with fixed roles and unique school IDs", async () => {
  const registration = {
    email: "new@example.test",
    password: "password123",
    school_id_number: "NEW-001",
    prefix: "",
    first_name: "New",
    middle_name: "",
    last_name: "Person",
    suffix_name: "",
    gender: "Female",
    religion: "Christian",
    birthday: "2000-01-01",
    mobile_number: "+639171234567",
    mother_name: "Mother",
    mother_email: "mother@example.test",
    mother_phone_number: "09171234567",
    mother_occupation: "",
    father_name: "Father",
    father_email: "",
    father_phone_number: "09171234567",
    father_occupation: "",
    region: "Region",
    province: "Province",
    city: "City",
    barangay: "Barangay",
    street: "Street",
    school_level: "Junior",
    grade: "Grade 7",
    section: "Agnes",
  }
  for (const [resource, role] of [
    ["manage-students", 5],
    ["manage-teachers", 4],
    ["manage-staff", 3],
    ["manage-admin", 2],
  ]) {
    const f = fixture()
    const body = {
      registration:
        role === 5
          ? registration
          : { ...registration, employee_number: "NEW-001" },
      advisory_sections: role === 4 ? ["section-a"] : [],
    }
    assert.equal(
      (await f.post("root", 1, resource, body)).status,
      200,
      resource
    )
    assert.equal(f.state.accounts["new-person"].access_role, role)
    assert.equal(f.state.accounts["new-person"].email_verified, true)
    assert.equal(f.state.information["new-person"].password, undefined)
    assert.equal(
      f.state[role === 5 ? "school_id_index" : "employee_number_index"][
        "NEW-001"
      ],
      "new-person"
    )
    assert.equal(
      f.state.information["new-person"][
        role === 5 ? "school_id_number" : "employee_number"
      ],
      "NEW-001"
    )
    if (role !== 5)
      assert.equal(
        f.state.information["new-person"].school_id_number,
        undefined
      )
    assert.equal((await f.post("root", 1, resource, body)).status, 409)
  }
  const f = fixture()
  for (const role of [2, 3, 4, 5])
    assert.equal(
      (await f.post("other", role, "manage-admin", { registration })).status,
      403
    )
  assert.equal(f.mutations(), 0)
})

test("avatars require authentication, validate uploads, replace only the current user's file and serve private images", async () => {
  let session = null
  let saved = { id: "old-avatar", mime_type: "image/png" }
  const paths = []
  const driveCalls = []
  let uploads = 0
  const { GET, POST } = moduleLoader({
    "@/lib/workspace-data": { loadPeople: async () => [] },
    "@/lib/session": { getCurrentSession: async () => session },
    "@/lib/firebase-admin": {
      getAdminDatabase: () => ({
        ref: (path) => {
          paths.push(path)
          return {
            get: async () => ({ val: () => saved }),
            transaction: async (update) => {
              saved = update(saved)
              return { committed: true }
            },
          }
        },
      }),
    },
    "@/lib/google-drive": {
      uploadReportPicture: async (bytes, mime, category) => {
        uploads++
        assert.equal(category, "avatar")
        return { id: "new-avatar", mime_type: mime }
      },
      driveRequest: async (path, init) => {
        driveCalls.push([path, init?.method])
        return new Response("image")
      },
    },
  })("app/api/profile/avatar/route.ts")
  function request(
    type = "image/png",
    origin = "https://school.test",
    bytes = [137, 80, 78, 71, 13, 10, 26, 10]
  ) {
    const form = new FormData()
    form.set(
      "avatar",
      new Blob([new Uint8Array(bytes)], { type }),
      "avatar.png"
    )
    form.set("user_id", "other-user")
    return new Request("https://school.test/api/profile/avatar", {
      method: "POST",
      headers: { origin },
      body: form,
    })
  }
  assert.equal((await GET(new Request("https://school.test/api/profile/avatar"))).status, 401)
  assert.equal((await POST(request())).status, 401)
  session = { userId: "signed-in-user" }
  assert.equal(
    (await POST(request("image/png", "https://foreign.test"))).status,
    403
  )
  assert.equal(
    (await POST(request("image/png", "https://school.test", [1, 2, 3]))).status,
    400
  )
  assert.equal(uploads, 0)
  assert.equal((await POST(request())).status, 200)
  assert.equal(saved.id, "new-avatar")
  assert.ok(paths.every((path) => path === "information/signed-in-user/avatar"))
  assert.ok(
    driveCalls.some(
      ([path, method]) => path.includes("old-avatar") && method === "DELETE"
    )
  )
  const image = await GET(new Request("https://school.test/api/profile/avatar"))
  assert.equal(image.status, 200)
  assert.equal(image.headers.get("cache-control"), "private, no-store")
  assert.equal(image.headers.get("content-type"), "image/png")
})


test("password changes enforce manager hierarchy, validate input and revoke sessions", async () => {
 const f=fixture()
 const input={id:"a", password:"New-password-123"}
 assert.equal((await f.post(null, 5, "password", input)).status,401)
 for(const [id,role] of [["staff",3],["teacher",4],["a",5]]) assert.equal((await f.post(id,role,"password",input)).status,403)
 assert.equal((await f.post("prefect",2,"password",{...input,id:"root"})).status,403)
 assert.equal((await f.post("prefect",2,"password",{...input,id:"prefect"})).status,403)
 assert.equal((await f.post("prefect",2,"password",input,"https://foreign.test")).status,403)
 assert.equal((await f.post("prefect",2,"password",{...input,password:"short"})).status,400)
 assert.equal(f.passwordUpdates.length,0)
 assert.equal((await f.post("prefect",2,"password",input)).status,200)
 assert.deepEqual(f.passwordUpdates,[["a",{password:input.password}]])
 assert.deepEqual(f.revokedUsers,["a"])
 assert.equal((await f.post("root",1,"password",{...input,id:"prefect"})).status,200)
 assert.deepEqual(f.revokedUsers,["a","prefect"])
})

test("managed profile edits persist full details without exposing them to other roles", async () => {
 const f=fixture()
 const {profileFields}=f.load("lib/profile.ts")
 const profile=Object.fromEntries(profileFields.map(({key})=>[key,""]))
 Object.assign(profile,{first_name:"Ana",last_name:"Santos",street:"Main",city:"Caloocan"})
 const body={id:"a",name:"Ana Santos",email:"a@example.test",role:5,active:true,profile}
 assert.equal((await f.post("prefect",2,"manage-students",body)).status,200)
 assert.equal(f.state.information.a.full_name,"Ana Santos")
 assert.equal(f.state.information.a.full_address,"Main, Caloocan")
 assert.equal((await f.post("prefect",2,"manage-students",{...body,profile:{...profile,first_name:""}})).status,400)
 const {loadWorkspace}=f.load("lib/workspace-data.ts")
 assert.equal((await loadWorkspace(f.user("prefect",2))).people.find(p=>p.id==="a").profile.city,"Caloocan")
 for(const [id,role] of [["staff",3],["teacher",4]]) assert.ok((await loadWorkspace(f.user(id,role))).people.every(p=>!p.profile))
})


test("advisory and student report tables use linked identities and full class assignments", async () => {
 const f=fixture()
 const data=await f.load("lib/workspace-data.ts").loadWorkspace(f.user("root",1))
 const {advisoryData,studentReports}=f.load("lib/advisory.ts")
 const teacher=data.people.find(person=>person.id==="teacher")
 const base={id:"linked", reporter_id:"b",victim_id:"a",suspect_id:"c"}
 data.reports=[base,{...base,id:"submitted",reporter_id:"a",victim_id:"",suspect_id:""},{...base,id:"unrelated",victim_id:"b",suspect_id:"b"}]
 const result=advisoryData(teacher,data)
 assert.deepEqual(result.students.map(p=>p.id).sort(),["a","c"])
 assert.deepEqual(result.reports.map(r=>r.id),["linked","submitted"])
 assert.deepEqual(result.sections.map(s=>s.id),["section-a"])
 const own=studentReports("a",data)
 assert.deepEqual(own.submitted.map(r=>r.id),["submitted"])
 assert.deepEqual(own.involved.map(r=>r.id),["linked"])
 const empty=advisoryData({...teacher,advisorySections:[]},data)
 assert.equal(empty.students.length,0)
 assert.equal(empty.reports.length,0)
 assert.equal(empty.sections.length,0)
})


test("report catalogs require system access and reject duplicates and reserved Other", async () => {
 const f=fixture()
 for(const resource of ["incident-types","locations"]) {
  assert.equal((await f.post("a",5,resource,{name:"New entry"})).status,403)
  assert.equal((await f.post("root",1,resource,{name:"New entry"})).status,200)
  assert.equal((await f.post("root",1,resource,{name:"new entry"})).status,409)
  const [id]=Object.entries(f.state.school_catalog[resource]).find(([,item])=>item.name==="New entry")
  assert.equal((await f.post("root",1,resource,{id,name:"Renamed",active:false})).status,200)
 }
 assert.equal((await f.post("root",1,"incident-types",{name:"Other"})).status,400)
})

test("report submission validates student identities, active catalogs and Other details before upload", async () => {
 let uploads=0
 const f=fixture({"@/lib/google-drive":{uploadReportPicture:async()=>{uploads++;return {id:"picture",mime_type:"image/png"}}}})
 const previous=process.env.GOOGLE_DRIVE_FOLDER_ID
 process.env.GOOGLE_DRIVE_FOLDER_ID="fixture-folder"
 const form=(changes={})=>{const data=new FormData();for(const [key,value] of Object.entries({victim_id:"a",suspect_id:"b",type:"Verbal",occurred_at:"2026-01-01T00:00:00.000Z",location:"Classroom",description:"An incident description.",...changes}))data.set(key,value);data.set("picture",new Blob([new Uint8Array([137,80,78,71,13,10,26,10])],{type:"image/png"}),"test.png");return data}
 try {
 for(const changes of [{victim_id:"teacher"},{suspect_id:"missing"},{type:"Unmanaged"},{location:"Unmanaged"},{type:"Other",other_type:" "}]) assert.equal((await f.post("a",5,"submit-report",form(changes))).status,400)
 f.state.school_catalog.locations.classroom.active=false
 assert.equal((await f.post("a",5,"submit-report",form())).status,400)
 f.state.school_catalog.locations.classroom.active=true
 assert.equal(uploads,0)
 assert.equal((await f.post("a",5,"submit-report",form({type:"Other",other_type:"Property damage"}))).status,200)
 const saved=Object.values(f.state.incident_reports).find(r=>r.picture?.id==="picture")
 assert.equal(saved.type,"Other: Property damage")
 assert.equal(saved.victim_name,"a")
 assert.equal(saved.suspect_name,"b")
 } finally {if(previous===undefined)delete process.env.GOOGLE_DRIVE_FOLDER_ID;else process.env.GOOGLE_DRIVE_FOLDER_ID=previous}
})


test("confirmed offenses are numbered by student and type, excluding unconfirmed and dismissed cases",()=>{
 const f=fixture();const {numberOffenses,suggestedOffenseAction}=f.load("lib/offenses.ts")
 const base=f.state.incident_reports["report-a"]
 const reports=[1,2,3,4,5].map(n=>({...base,id:"case-"+n,type:"Late",suspect_id:"a",status:"Resolved",offense_confirmed:true,created_at:n,occurred_at:"2026-01-0"+n+"T00:00:00.000Z"}))
 reports.push({...reports[0],id:"pending",status:"Pending"},{...reports[0],id:"dismissed",status:"Dismissed"},{...reports[0],id:"unconfirmed",offense_confirmed:false},{...reports[0],id:"other-student",suspect_id:"b"},{...reports[0],id:"other-type",type:"Physical"})
 const numbered=numberOffenses(reports.reverse())
 for(let n=1;n<=5;n++)assert.equal(numbered.find(r=>r.id==="case-"+n).offense_number,n)
 for(const id of ["pending","dismissed","unconfirmed"])assert.equal(numbered.find(r=>r.id===id).offense_number,0)
 for(const id of ["other-student","other-type"])assert.equal(numbered.find(r=>r.id===id).offense_number,1)
 assert.equal(suggestedOffenseAction(5,{actions:["first","second","third","fourth"]}),"fourth")
})

test("offense policy is configurable only by system managers",async()=>{
 const f=fixture();const actions=["Counseling","Written warning","Parent meeting","Administration review"]
 for(const [id,role] of [["a",5],["prefect",2],["staff",3]])assert.equal((await f.post(id,role,"offense-policy",{actions})).status,403)
 assert.equal((await f.post("root",1,"offense-policy",{actions:actions.slice(1)})).status,400)
 assert.equal((await f.post("root",1,"offense-policy",{actions})).status,200)
 assert.deepEqual((await f.load("lib/offense-policy-data.ts").loadOffensePolicy()).actions,actions)
})

test("confirmed offense review persists the action, validates confirmation, and clears closed cases",async()=>{
 const f=fixture();const base={id:"report-a",status:"Resolved",suspect_id:"a",victim_id:"b",resolution:"The investigation is complete.",offense_confirmed:true,disciplinary_action:"Verbal warning and counseling."}
 for(const changes of [{status:"Pending"},{status:"Dismissed"},{suspect_id:""},{disciplinary_action:""}])assert.equal((await f.post("prefect",2,"manage-reports",{...base,...changes})).status,400)
 assert.equal((await f.post("a",5,"manage-reports",base)).status,403)
 assert.equal((await f.post("prefect",2,"manage-reports",base)).status,200)
 const {loadWorkspace}=f.load("lib/workspace-data.ts")
 let data=await loadWorkspace(f.user("root",1));assert.equal(data.reports.find(r=>r.id==="report-a").offense_number,1)
 assert.equal(data.reports.find(r=>r.id==="report-a").disciplinary_action,base.disciplinary_action)
 assert.equal(data.records.find(r=>r.id==="a").clearance,"Cleared")
 assert.equal(data.records.find(r=>r.id==="a").confirmedOffenses,1)
 assert.equal((await f.post("prefect",2,"manage-reports",{...base,status:"Under Review",offense_confirmed:false})).status,200)
 data=await loadWorkspace(f.user("root",1));assert.equal(data.records.find(r=>r.id==="a").clearance,"On Hold");assert.equal(data.records.find(r=>r.id==="a").confirmedOffenses,0)
 assert.equal((await f.post("prefect",2,"manage-reports",{...base,status:"Dismissed",offense_confirmed:false})).status,200)
 data=await loadWorkspace(f.user("root",1));assert.equal(data.records.find(r=>r.id==="a").clearance,"Cleared")
 assert.equal((await f.post("staff",3,"manage-clearance",{id:"a",hold:true,note:"Another school requirement remains."})).status,200)
 data=await loadWorkspace(f.user("root",1));assert.equal(data.records.find(r=>r.id==="a").clearance,"On Hold");assert.ok(data.records.find(r=>r.id==="a").clearanceReason.includes("Other hold"))
 assert.equal((await f.post("staff",3,"manage-clearance",{id:"a",hold:false,note:"Other requirement completed."})).status,200)
 data=await loadWorkspace(f.user("root",1));assert.equal(data.records.find(r=>r.id==="a").clearance,"Cleared")
})

test("clearance remains held until every open suspect case closes, without holding a victim",async()=>{
 const f=fixture();f.state.incident_reports["extra"]={...f.state.incident_reports["report-a"],suspect_id:"a",victim_id:"c",status:"Under Review"}
 f.state.incident_reports["report-a"].suspect_id="a"
 const {loadWorkspace}=f.load("lib/workspace-data.ts")
 let data=await loadWorkspace(f.user("root",1));assert.equal(data.records.find(r=>r.id==="a").openCases,2);assert.equal(data.records.find(r=>r.id==="c").clearance,"Cleared")
 f.state.incident_reports["report-a"].status="Resolved"
 data=await loadWorkspace(f.user("root",1));assert.equal(data.records.find(r=>r.id==="a").clearance,"On Hold")
 f.state.incident_reports.extra.status="Dismissed"
 data=await loadWorkspace(f.user("root",1));assert.equal(data.records.find(r=>r.id==="a").clearance,"Cleared")
})
