"use client"
import { SearchDropdown } from "@/components/ui/search-dropdown"
import { AdvisorySelector } from "@/components/workspace/advisory-selector"
import { Field, control } from "@/components/workspace/field"
import { useState } from "react"
import { emergencyFields } from "@/lib/emergency-contact"
import { ACCESS_ROLES } from "@/lib/access-control"
import { type Person, type WorkspaceData } from "@/lib/workspace"
import {
  schoolSectionLabel,
  activeSchoolSections,
} from "@/components/workspace/school-helpers"
export function AccountFields({
  person,
  data,
  module,
  defaultRole,
  extendedDetails = false,
}: {
  person: Person | null
  data: WorkspaceData
  module: string
  defaultRole: number
  extendedDetails?: boolean
}) {
  const [selectedRole, setSelectedRole] = useState(person?.role ?? defaultRole)
  const [advisorySections, setAdvisorySections] = useState(
    person?.advisorySections || []
  )
  const sectionLabel = schoolSectionLabel(data)
  const activeSections = activeSchoolSections(data)
  return (
    <>
      {!extendedDetails && (
        <Field label="Full name">
          <input
            className={control}
            name="name"
            required
            maxLength={180}
            defaultValue={person?.name}
          />
        </Field>
      )}
      <Field label="Email">
        <input
          className={control}
          name="email"
          type="email"
          required
          readOnly={Boolean(person)}
          defaultValue={person?.email}
        />
      </Field>
      {!person && (
        <Field label="Initial password">
          <input
            className={control}
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
          />
          <span className="text-xs text-muted-foreground">
            Provisioned accounts can sign in immediately. Share the initial
            password securely with the account holder.
          </span>
        </Field>
      )}
      {module === "access-roles" ? (
        <Field label="Access role">
          <SearchDropdown
            name="role"
            value={String(selectedRole)}
            onValueChange={(value) => setSelectedRole(Number(value))}
            searchPlaceholder="Search access roles..."
            options={Object.entries(ACCESS_ROLES).map(([id, name]) => ({
              value: id,
              label: id + " ? " + name,
            }))}
          />
        </Field>
      ) : (
        <input type="hidden" name="role" value={selectedRole} />
      )}
      {person?.role === 5 || selectedRole === 5 ? (
        <Field label="School / year / section">
          <SearchDropdown
            name="section_id"
            defaultValue={person?.sectionId || ""}
            searchPlaceholder="Search school assignments..."
            options={[
              { value: "", label: "Keep current school assignment" },
              ...activeSections.map((s) => ({
                value: s.id,
                label: sectionLabel(s.id),
              })),
            ]}
          />
        </Field>
      ) : (
        <input type="hidden" name="section_id" value="" />
      )}
      {selectedRole === 4 && (
        <div className="grid gap-2 md:col-span-2">
          <span className="font-medium">Advisory sections</span>
          <AdvisorySelector
            data={data}
            value={advisorySections}
            onChange={setAdvisorySections}
          />
        </div>
      )}
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="active"
          defaultChecked={person?.active ?? true}
        />{" "}
        Account active
      </label>
      {!extendedDetails && module === "manage-students" && (
        <>
          <h3 className="font-semibold md:col-span-2">Emergency contact</h3>
          {emergencyFields.map((field) => (
            <Field key={field.key} label={field.label}>
              <input
                className={control}
                name={field.key}
                type={field.type}
                maxLength={field.max}
                defaultValue={person?.emergencyContact?.[field.key] || ""}
              />
            </Field>
          ))}
        </>
      )}
    </>
  )
}
