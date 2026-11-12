import { type WorkspaceData } from "@/lib/workspace"
export function schoolSectionLabel(data: WorkspaceData) {
  return function sectionLabel(id: string) {
    const section = data.catalog.sections.find((s) => s.id === id)
    const year = data.catalog.yearLevels.find(
      (y) => y.id === section?.parent_id
    )
    const school = data.catalog.schoolLevels.find(
      (s) => s.id === year?.parent_id
    )
    return [school?.name, year?.name, section?.name].filter(Boolean).join(" / ")
  }
}
export function activeSchoolSections(data: WorkspaceData) {
  return data.catalog.sections.filter(
    (section) =>
      section.active &&
      data.catalog.yearLevels.some(
        (year) =>
          year.id === section.parent_id &&
          year.active &&
          data.catalog.schoolLevels.some(
            (school) => school.id === year.parent_id && school.active
          )
      )
  )
}
