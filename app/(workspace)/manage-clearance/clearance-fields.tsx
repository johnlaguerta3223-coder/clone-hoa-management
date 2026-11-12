"use client"
import { Field, control } from "@/components/workspace/field"
import { type StudentRecord } from "@/lib/workspace"
export function ClearanceFields({ clearance }: { clearance: StudentRecord }) {
  return (
    <>
      <p>
        {clearance.name} — {clearance.openCases} open case(s)
      </p>
      <label className="flex items-center gap-2 text-sm">
        <input
          name="hold"
          type="checkbox"
          defaultChecked={clearance.manualHold}
        />{" "}
        Other clearance hold
      </label>
      <div className="md:col-span-2">
        <Field label="Reason / clearance note">
          <textarea
            className={control}
            name="note"
            minLength={3}
            maxLength={1000}
            required
            defaultValue={clearance.note}
          />
        </Field>
      </div>
      <p className="text-xs text-muted-foreground md:col-span-2">
        Pending and under-review cases automatically put clearance On Hold. When
        all cases are resolved or dismissed, clearance becomes Cleared unless
        this separate hold remains. The note is visible to the student.
      </p>
    </>
  )
}
