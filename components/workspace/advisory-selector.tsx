"use client"

import { useState } from "react"
import type { WorkspaceData } from "@/lib/workspace"
import {
  activeSchoolSections,
  schoolSectionLabel,
} from "@/components/workspace/school-helpers"
import { SearchDropdown } from "@/components/ui/search-dropdown"
import { Button } from "@/components/ui/button"

export function AdvisorySelector({
  data,
  value,
  onChange,
}: {
  data: WorkspaceData
  value: string[]
  onChange: (value: string[]) => void
}) {
  const [schoolId, setSchoolId] = useState("")
  const [yearId, setYearId] = useState("")
  const sectionLabel = schoolSectionLabel(data)
  const sections = activeSchoolSections(data).filter(
    (s) => s.parent_id === yearId
  )
  return (
    <div className="grid gap-3">
      <label className="grid gap-1">
        School Level
        <SearchDropdown
          value={schoolId}
          onValueChange={(value) => {
            setSchoolId(value)
            setYearId("")
          }}
          placeholder="Select school level"
          searchPlaceholder="Search school levels..."
          options={data.catalog.schoolLevels
            .filter((s) => s.active)
            .map((s) => ({ value: s.id, label: s.name }))}
        />
      </label>
      <label className="grid gap-1">
        Year Level
        <SearchDropdown
          value={yearId}
          disabled={!schoolId}
          onValueChange={setYearId}
          placeholder="Select year level"
          searchPlaceholder="Search year levels..."
          options={data.catalog.yearLevels
            .filter((y) => y.active && y.parent_id === schoolId)
            .map((y) => ({ value: y.id, label: y.name }))}
        />
      </label>
      <label className="grid gap-1">
        Section
        <SearchDropdown
          value=""
          disabled={!yearId}
          onValueChange={(id) => {
            if (id && !value.includes(id)) onChange([...value, id])
          }}
          placeholder="Select section to add"
          searchPlaceholder="Search sections..."
          options={sections
            .filter((s) => !value.includes(s.id))
            .map((s) => ({ value: s.id, label: s.name }))}
        />
      </label>
      {yearId && !sections.length && (
        <p className="text-xs text-muted-foreground">
          No active sections in this year level.
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        Add advisory sections from any school and year level.
      </p>
      {value.map((id) => (
        <div key={id} className="flex items-center justify-between gap-2">
          <input type="hidden" name="advisory_sections" value={id} />
          <span>{sectionLabel(id) || id}</span>
          <Button
            type="button"
            variant="ghost"
            onClick={() => onChange(value.filter((item) => item !== id))}
            aria-label={`Remove ${sectionLabel(id) || id}`}
          >
            Remove
          </Button>
        </div>
      ))}
    </div>
  )
}
