import { type Person, type SchoolCatalog } from "@/lib/workspace"

export function summarizePeople(people: Person[], catalog: SchoolCatalog) {
  const sections = new Map<
    string,
    { id: string; label: string; count: number }
  >()
  for (const section of catalog.sections) {
    const year = catalog.yearLevels.find(
      (item) => item.id === section.parent_id
    )
    const school = catalog.schoolLevels.find(
      (item) => item.id === year?.parent_id
    )
    sections.set(section.id, {
      id: section.id,
      label: [school?.name, year?.name, section.name]
        .filter(Boolean)
        .join(" / "),
      count: 0,
    })
  }
  const students = people.filter((person) => person.role === 5)
  for (const student of students) {
    const label = [student.schoolLevel, student.yearLevel, student.section]
      .filter(Boolean)
      .join(" / ")
    // Legacy registrations have labels rather than section IDs. Match the full hierarchy.
    const legacy = !student.sectionId
      ? [...sections.values()].find((section) => section.label === label)
      : undefined
    const id =
      student.sectionId ||
      legacy?.id ||
      (label ? `legacy:${label}` : "unassigned")
    const section = sections.get(id) || {
      id,
      label: label || "Unassigned",
      count: 0,
    }
    section.count++
    sections.set(id, section)
  }
  return {
    students: students.length,
    staff: people.filter((person) => person.role === 3).length,
    admins: people.filter((person) => person.role === 2).length,
    sections: [...sections.values()].sort((a, b) =>
      a.label.localeCompare(b.label)
    ),
  }
}
