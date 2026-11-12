"use client"
import { useState } from "react"
import { format } from "date-fns"
import { Field, control } from "@/components/workspace/field"
import { SearchDropdown } from "@/components/ui/search-dropdown"
import { Calendar } from "@/components/ui/calendar"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { PictureInput } from "./picture-input"
import type { CatalogItem } from "@/lib/workspace"
export type ReportStudent = {
  id: string
  name: string
  schoolLevel: string
  yearLevel: string
  section: string
}
function StudentPicker({
  label,
  name,
  students,
}: {
  label: string
  name: string
  students: ReportStudent[]
}) {
  const [school, setSchool] = useState("")
  const [year, setYear] = useState("")
  const [section, setSection] = useState("")
  const [selected, setSelected] = useState("")
  const unique = (values: string[]) =>
    [...new Set(values.filter(Boolean))].sort()
  const matching = students.filter(
    (s) =>
      s.schoolLevel === school && s.yearLevel === year && s.section === section
  )
  const studentLabel = (s: ReportStudent) =>
    s.name +
    (matching.filter((p) => p.name === s.name).length > 1
      ? " (student " + (matching.indexOf(s) + 1) + ")"
      : "")
  return (
    <fieldset className="grid gap-3 rounded-lg border p-4">
      <legend className="px-1 text-sm font-medium">{label}</legend>
      <Field label="School level">
        <SearchDropdown
          name=""
          value={school}
          options={unique(students.map((s) => s.schoolLevel))}
          required
          onValueChange={(v) => {
            setSchool(v)
            setYear("")
            setSection("")
            setSelected("")
          }}
        />
      </Field>
      <Field label="Grade / year">
        <SearchDropdown
          name=""
          value={year}
          options={unique(
            students
              .filter((s) => s.schoolLevel === school)
              .map((s) => s.yearLevel)
          )}
          required
          disabled={!school}
          onValueChange={(v) => {
            setYear(v)
            setSection("")
            setSelected("")
          }}
        />
      </Field>
      <Field label="Section">
        <SearchDropdown
          name=""
          value={section}
          options={unique(
            students
              .filter((s) => s.schoolLevel === school && s.yearLevel === year)
              .map((s) => s.section)
          )}
          required
          disabled={!year}
          onValueChange={(v) => {
            setSection(v)
            setSelected("")
          }}
        />
      </Field>
      <Field label="Student">
        <SearchDropdown
          name=""
          value={selected}
          options={matching.map(studentLabel)}
          required
          disabled={!section}
          searchPlaceholder="Search student names..."
          onValueChange={setSelected}
        />
      </Field>
      <input
        type="hidden"
        name={name}
        value={matching.find((s) => studentLabel(s) === selected)?.id || ""}
      />
      {!students.length && (
        <p className="text-xs text-muted-foreground">
          No active students available.
        </p>
      )}
    </fieldset>
  )
}
export function ReportFields({
  students,
  incidentTypes,
  locations,
}: {
  students: ReportStudent[]
  incidentTypes: CatalogItem[]
  locations: CatalogItem[]
}) {
  const [type, setType] = useState("")
  const [location, setLocation] = useState("")
  const [date, setDate] = useState<Date>()
  const [time, setTime] = useState("")
  const [open, setOpen] = useState(false)
  return (
    <>
      <StudentPicker
        label="Victim's name"
        name="victim_id"
        students={students}
      />
      <StudentPicker
        label="Suspect's name"
        name="suspect_id"
        students={students}
      />
      <Field label="Incident type">
        <SearchDropdown
          name="type"
          value={type}
          options={[
            ...incidentTypes
              .filter((t) => t.active && t.name.toLowerCase() !== "other")
              .map((t) => t.name),
            "Other",
          ]}
          required
          onValueChange={setType}
        />
      </Field>
      {type === "Other" && (
        <Field label="Specify other incident type">
          <input
            className={control}
            name="other_type"
            required
            maxLength={180}
            placeholder="Describe the incident type"
          />
        </Field>
      )}
      <Field label="Location">
        <SearchDropdown
          name="location"
          value={location}
          options={locations.filter((l) => l.active).map((l) => l.name)}
          required
          onValueChange={setLocation}
        />
        {!locations.some((l) => l.active) && (
          <p className="text-xs text-muted-foreground">
            An administrator must add a location in Manage System.
          </p>
        )}
      </Field>
      <Field label="Incident date">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              className="h-10 justify-start"
            >
              {date ? format(date, "MMMM d, yyyy") : "Select date"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0">
            <Calendar
              mode="single"
              selected={date}
              onSelect={(v) => {
                setDate(v)
                setOpen(false)
              }}
              disabled={{ after: new Date() }}
              captionLayout="dropdown"
            />
          </PopoverContent>
        </Popover>
        <input
          className="sr-only"
          aria-label="Incident date"
          value={date ? format(date, "yyyy-MM-dd") : ""}
          required
          onChange={() => {}}
          onInvalid={() => setOpen(true)}
          tabIndex={-1}
        />
      </Field>
      <Field label="Incident time">
        <input
          className={control}
          aria-label="Incident time"
          type="time"
          required
          value={time}
          onChange={(e) => setTime(e.target.value)}
        />
      </Field>
      <input
        type="hidden"
        name="occurred_at"
        value={date && time ? format(date, "yyyy-MM-dd") + "T" + time : ""}
      />
      <div className="md:col-span-2">
        <PictureInput />
      </div>
      <div className="md:col-span-2">
        <Field label="Detailed description">
          <textarea
            className={control + " min-h-32"}
            name="description"
            required
            minLength={10}
            maxLength={5000}
            placeholder="Describe what happened."
          />
        </Field>
      </div>
    </>
  )
}
