import type { Person, SchoolCatalog, WorkspaceData } from "@/lib/workspace"

export function isAdvisoryStudent(
  student: Person,
  teacher: Person | undefined,
  catalog: SchoolCatalog
) {
  if (!teacher || student.role !== 5) return false
  if (student.sectionId)
    return teacher.advisorySections.includes(student.sectionId)
  // Existing registrations store labels. Match the complete hierarchy, never section name alone.
  return catalog.sections.some((section) => {
    const year = catalog.yearLevels.find(
      (item) => item.id === section.parent_id
    )
    const school = catalog.schoolLevels.find(
      (item) => item.id === year?.parent_id
    )
    return (
      teacher.advisorySections.includes(section.id) &&
      section.name === student.section &&
      year?.name === student.yearLevel &&
      school?.name === student.schoolLevel
    )
  })
}

export function advisoryData(teacher: Person, data: WorkspaceData) {
  const students = data.people.filter((person) =>
    isAdvisoryStudent(person, teacher, data.catalog)
  )
  const ids = new Set(students.map((person) => person.id))
  return {
    students,
    sections: data.catalog.sections.filter((section) =>
      teacher.advisorySections.includes(section.id)
    ),
    reports: data.reports.filter((report) =>
      [report.reporter_id, report.victim_id, report.suspect_id].some((id) =>
        ids.has(id)
      )
    ),
  }
}
export function studentReports(studentId: string, data: WorkspaceData) {
  return {
    submitted: data.reports.filter(
      (report) => report.reporter_id === studentId
    ),
    involved: data.reports.filter(
      (report) =>
        report.victim_id === studentId || report.suspect_id === studentId
    ),
  }
}
