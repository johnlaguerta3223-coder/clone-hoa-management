import "server-only"
import { getAdminDatabase } from "@/lib/firebase-admin"
import {
  profileFields,
  type ProfileDetails,
  type ProfileInput,
} from "@/lib/profile"

export async function loadProfile(userId: string): Promise<ProfileDetails> {
  const db = getAdminDatabase()
  const information = await db.ref(`information/${userId}`).get()
  const info = information.val() ?? {}
  const fields = Object.fromEntries(
    profileFields.map(({ key }) => [
      key,
      typeof info[key] === "string" ? info[key] : "",
    ])
  ) as ProfileInput
  return {
    ...fields,
    full_name: info.full_name || "",
    username: info.username || "",
    full_address: info.full_address || "",
  }
}
