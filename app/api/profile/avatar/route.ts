import { getCurrentSession } from "@/lib/session"
import { getAdminDatabase } from "@/lib/firebase-admin"
import { driveRequest, uploadReportPicture } from "@/lib/google-drive"
import { MAX_PICTURE_BYTES, pictureMime } from "@/lib/report-picture"

export const runtime = "nodejs"
import {
  loadPeople,
  loadCatalog,
  isAdvisoryStudent,
} from "@/lib/workspace-data"

type Avatar = { id: string; mime_type: string }
const failure = (error: string, status: number) =>
  Response.json(
    { error },
    { status, headers: { "Cache-Control": "private, no-store" } }
  )
const removeFile = (id: string) =>
  driveRequest(
    `drive/v3/files/${encodeURIComponent(id)}?supportsAllDrives=true`,
    { method: "DELETE" }
  )

export async function GET(request: Request) {
  try {
    const session = await getCurrentSession()
    if (!session) return failure("Please sign in.", 401)
    const userId =
      new URL(request.url).searchParams.get("userId") || session.userId
    if (userId !== session.userId) {
      const people = await loadPeople()
      const person = people.find((item) => item.id === userId)
      const allowed =
        person &&
        (session.role <= 2 ||
          (person.role === 5 &&
            (session.role === 3 ||
              (session.role === 4 &&
                isAdvisoryStudent(
                  person,
                  people.find((item) => item.id === session.userId),
                  await loadCatalog()
                )))))
      if (!allowed) return failure("Avatar not found.", 404)
    }
    const avatar = (
      await getAdminDatabase().ref(`information/${userId}/avatar`).get()
    ).val() as Avatar | null
    if (!avatar) return failure("No avatar uploaded.", 404)
    const file = await driveRequest(
      `drive/v3/files/${encodeURIComponent(avatar.id)}?alt=media&supportsAllDrives=true`
    )
    return new Response(file.body, {
      headers: {
        "Content-Type": avatar.mime_type,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    })
  } catch {
    return failure("Unable to load avatar.", 502)
  }
}

export async function POST(request: Request) {
  try {
    const session = await getCurrentSession()
    if (!session) return failure("Please sign in.", 401)
    if (request.headers.get("origin") !== new URL(request.url).origin)
      return failure("Invalid request origin.", 403)
    if (!request.headers.get("content-type")?.includes("multipart/form-data"))
      return failure("Choose an image to upload.", 400)
    const limit = MAX_PICTURE_BYTES + 64 * 1024
    if (Number(request.headers.get("content-length")) > limit)
      return failure("Avatar must be 5 MB or smaller.", 413)
    const reader = request.body?.getReader()
    if (!reader) return failure("Choose an image to upload.", 400)
    const chunks: Uint8Array[] = []
    let size = 0
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > limit) {
        await reader.cancel()
        return failure("Avatar must be 5 MB or smaller.", 413)
      }
      chunks.push(value)
    }
    let form: FormData
    try {
      form = await new Response(Buffer.concat(chunks), {
        headers: { "Content-Type": request.headers.get("content-type")! },
      }).formData()
    } catch {
      return failure("Invalid upload.", 400)
    }
    const files = form.getAll("avatar")
    const file = files[0]
    if (files.length !== 1 || !(file instanceof File) || !file.size)
      return failure("Choose one image to upload.", 400)
    if (file.size > MAX_PICTURE_BYTES)
      return failure("Avatar must be 5 MB or smaller.", 413)
    const bytes = new Uint8Array(await file.arrayBuffer())
    const mime = pictureMime(bytes)
    if (!mime || mime !== file.type)
      return failure("Choose a JPG, PNG, or WebP image.", 400)
    const reference = getAdminDatabase().ref(
      `information/${session.userId}/avatar`
    )
    const avatar = await uploadReportPicture(bytes, mime, "avatar")
    let previous: Avatar | null = null
    try {
      const result = await reference.transaction(
        (current: Avatar | null) => {
          previous = current
          return { ...avatar, updated_at: Date.now() }
        },
        undefined,
        false
      )
      if (!result.committed) throw new Error("Avatar update was not committed.")
    } catch (error) {
      await removeFile(avatar.id).catch(() =>
        console.error("Incomplete avatar cleanup failed")
      )
      throw error
    }
    const oldAvatar = previous as Avatar | null
    if (oldAvatar?.id && oldAvatar.id !== avatar.id)
      await removeFile(oldAvatar.id).catch(() =>
        console.error("Previous avatar cleanup failed")
      )
    return Response.json(
      { success: true },
      { headers: { "Cache-Control": "private, no-store" } }
    )
  } catch (error) {
    console.error("Avatar upload failed", error)
    return failure(
      "Unable to update avatar. Please try again or contact your administrator.",
      502
    )
  }
}
