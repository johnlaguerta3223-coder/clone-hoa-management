import "server-only"
import { isOpenCase, isConfirmedOffense, numberOffenses } from "@/lib/offenses"
import { isAdvisoryStudent } from "@/lib/advisory"
export { isAdvisoryStudent } from "@/lib/advisory"
import { profileFields, type ProfileInput } from "@/lib/profile"

import { cache } from "react"
import { parseAccessRole } from "@/lib/access-control"
import { getAdminDatabase } from "@/lib/firebase-admin"
import type { AppSession } from "@/lib/session"
import { emergencyFields, type EmergencyContact } from "@/lib/emergency-contact"
import type {
  CatalogItem,
  Incident,
  Person,
  SchoolCatalog,
  StudentRecord,
  WorkspaceData,
} from "@/lib/workspace"

type Account = { access_role?: unknown; email?: string; username?: string; active?: boolean }
type Information = {
  avatar?: { id?: string; updated_at?: number }
  full_name?: string
  username?: string
  school_id_number?: string
  employee_number?: string
}
type School = {
  school_level?: string
  grade?: string
  section?: string
  section_id?: string
  advisory_sections?: string[]
}
export type Clearance = {
  hold?: boolean
  note?: string
  updated_at?: number
  updated_by?: string
}

export const loadCatalog = cache(async (): Promise<SchoolCatalog> => {
  const snapshot = await getAdminDatabase().ref("school_catalog").get()
  const data = snapshot.val() ?? {}
  const list = (key: string): CatalogItem[] =>
    Object.entries(data[key] ?? {})
      .map(([id, item]) => {
        const value = item as CatalogItem
        return {
          id,
          name: value.name,
          parent_id: value.parent_id || "",
          active: value.active === true,
        }
      })
      .sort((a, b) => a.name.localeCompare(b.name))
  return {
    schoolLevels: list("school-levels"),
    incidentTypes: list("incident-types"),
    locations: list("locations"),
    yearLevels: list("year-levels"),
    sections: list("sections"),
  }
})

export const loadPeople = cache(async (): Promise<Person[]> => {
  const db = getAdminDatabase()
  const [a, i, s] = await Promise.all([
    db.ref("accounts").get(),
    db.ref("information").get(),
    db.ref("school_information").get(),
  ])
  const accounts = (a.val() ?? {}) as Record<string, Account>
  const information = (i.val() ?? {}) as Record<string, Information>
  const schools = (s.val() ?? {}) as Record<string, School>
  return Object.entries(accounts)
    .flatMap(([id, account]) => {
      const role = parseAccessRole(account.access_role)
      if (!role) return []
      const school = schools[id]
      return [
        {
          id,
          role,
          avatarUrl: information[id]?.avatar?.id
            ? `/api/profile/avatar?userId=${encodeURIComponent(id)}&v=${information[id]?.avatar?.updated_at || 0}`
            : undefined,
          name:
            information[id]?.full_name || account.email || "Unnamed account",
          email: account.email || "",
          username: account.username || information[id]?.username || "",
          schoolId:
            (role === 5
              ? information[id]?.school_id_number
              : information[id]?.employee_number ||
                information[id]?.school_id_number) || "",
          active: account.active === true,
          schoolLevel: school?.school_level || "",
          yearLevel: school?.grade || "",
          section: school?.section || "",
          sectionId: school?.section_id || "",
          advisorySections: Array.isArray(school?.advisory_sections)
            ? school.advisory_sections
            : [],
        },
      ]
    })
    .sort((a, b) => a.name.localeCompare(b.name))
})

export function makeStudentRecord(
  person: Person,
  reports: Incident[],
  clearance?: Clearance
): StudentRecord {
  const cases = reports.filter((item) => item.suspect_id === person.id)
  const openCases = cases.filter(isOpenCase).length
  return {
    id: person.id,
    name: person.name,
    email: person.email,
    avatarUrl: person.avatarUrl,
    schoolId: person.schoolId,
    schoolLevel: person.schoolLevel,
    yearLevel: person.yearLevel,
    section: person.section,
    openCases,
    confirmedOffenses: cases.filter(isConfirmedOffense).length,
    clearanceReason:
      [
        openCases ? `${openCases} open case(s)` : "",
        clearance?.hold
          ? "Other hold: " + (clearance.note || "Contact staff")
          : "",
      ]
        .filter(Boolean)
        .join("; ") || "All cases closed; no other holds.",
    resolvedCases: cases.filter((item) => item.status === "Resolved").length,
    clearance: openCases || clearance?.hold ? "On Hold" : "Cleared",
    note: clearance?.note || "",
    manualHold: clearance?.hold === true,
  }
}

export const loadWorkspace = cache(
  async (session: AppSession): Promise<WorkspaceData> => {
    const db = getAdminDatabase()
    const [people, catalog, reportSnapshot, clearanceSnapshot] =
      await Promise.all([
        loadPeople(),
        loadCatalog(),
        db.ref("incident_reports").get(),
        db.ref("student_clearance").get(),
      ])
    const allReports = Object.entries(reportSnapshot.val() ?? {})
      .map(([id, item]) => {
        const r = item as Incident
        return {
          id,
          reporter_id: r.reporter_id,
          victim_id: r.victim_id,
          victim_name: r.victim_name,
          suspect_id: r.suspect_id,
          suspect_name: r.suspect_name,
          type: r.type,
          occurred_at: r.occurred_at,
          location: r.location,
          description: r.description,
          picture: r.picture,
          status: r.status,
          resolution: r.resolution,
          offense_confirmed: r.offense_confirmed === true,
          disciplinary_action: r.disciplinary_action || "",
          created_at: r.created_at,
        }
      })
      .sort((a, b) => b.created_at - a.created_at)
    const clearances = (clearanceSnapshot.val() ?? {}) as Record<
      string,
      Clearance
    >
    const ownPerson = people.find((person) => person.id === session.userId)
    // Parent contacts are supplied only to the roles that can manage students.
    const parentInfo =
      session.role <= 2 ? ((await db.ref("information").get()).val() ?? {}) : {}
    const managementPeople =
      session.role <= 2
        ? people.map((person) => ({
            ...person,
            profile: Object.fromEntries(
              profileFields.map(({ key }) => [
                key,
                typeof parentInfo[person.id]?.[key] === "string"
                  ? parentInfo[person.id][key]
                  : "",
              ])
            ) as ProfileInput,
            fullAddress:
              typeof parentInfo[person.id]?.full_address === "string"
                ? parentInfo[person.id].full_address
                : "",
            ...(person.role === 5
              ? {
                  emergencyContact: Object.fromEntries(
                    emergencyFields.map(({ key }) => [
                      key,
                      typeof parentInfo[person.id]?.[key] === "string"
                        ? parentInfo[person.id][key]
                        : "",
                    ])
                  ) as EmergencyContact,
                }
              : {}),
          }))
        : people
    const visibleStudents = people.filter(
      (person) =>
        person.role === 5 &&
        (session.role <= 3 ||
          (session.role === 4
            ? isAdvisoryStudent(person, ownPerson, catalog)
            : person.id === session.userId))
    )
    const ids = new Set(visibleStudents.map((person) => person.id))
    const reports = numberOffenses(allReports).filter(
      (item) =>
        session.role <= 3 ||
        (session.role === 4
          ? ids.has(item.reporter_id) ||
            ids.has(item.victim_id) ||
            ids.has(item.suspect_id)
          : item.reporter_id === session.userId)
    )
    return {
      people:
        session.role <= 2
          ? managementPeople
          : session.role === 5
            ? people.filter((person) => person.id === session.userId)
            : visibleStudents,
      catalog,
      reports:
        session.role === 3
          ? reports.map((item) => ({
              ...item,
              reporter_id: "",
              victim_id: "",
              victim_name: "",
              description: "",
              picture: undefined,
              resolution: "",
              disciplinary_action: "",
              location: "",
            }))
          : reports,
      records: visibleStudents.map((person) =>
        makeStudentRecord(person, allReports, clearances[person.id])
      ),
    }
  }
)
