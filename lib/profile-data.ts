import "server-only"
import { getAdminDatabase } from "@/lib/firebase-admin"
import {
  profileFields,
  type ProfileDetails,
  type ProfileInput,
} from "@/lib/profile"

export async function loadProfile(userId: string): Promise<ProfileDetails> {
  const db = getAdminDatabase()
  const [information, school] = await Promise.all([
    db.ref(`information/${userId}`).get(),
    db.ref(`school_information/${userId}`).get(),
  ])
  const info = information.val() ?? {}
  const assignment = school.val() ?? {}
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
    school_id_number: info.school_id_number || "",
    employee_number: info.employee_number || "",
    school_level: assignment.school_level || "",
    grade: assignment.grade || "",
    section: assignment.section || "",
    advisory_sections: Array.isArray(assignment.advisory_sections)
      ? assignment.advisory_sections
      : [],
  }
}
