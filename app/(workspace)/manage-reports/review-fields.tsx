"use client"

import { formatFullDate } from "@/lib/date-format"
import { useState } from "react"
import {
  numberOffenses,
  suggestedOffenseAction,
  DEFAULT_OFFENSE_ACTIONS,
  type OffensePolicy,
} from "@/lib/offenses"
import { Button } from "@/components/ui/button"
import { SearchDropdown } from "@/components/ui/search-dropdown"
import { Field, control } from "@/components/workspace/field"
import { REPORT_STATUSES, type Incident, type Person } from "@/lib/workspace"
export function ReviewFields({
  reports = [],
  policy = { actions: [...DEFAULT_OFFENSE_ACTIONS] },
  report,
  students,
}: {
  reports?: Incident[]
  policy?: OffensePolicy
  report: Incident
  students: Person[]
}) {
  const [status, setStatus] = useState<string>(report.status)
  const [suspect, setSuspect] = useState(report.suspect_id)
  const [confirmed, setConfirmed] = useState(report.offense_confirmed === true)
  const [action, setAction] = useState(report.disciplinary_action || "")
  const history = numberOffenses(
    reports.filter(
      (r) =>
        r.id !== report.id &&
        r.suspect_id === suspect &&
        r.offense_confirmed &&
        r.status === "Resolved"
    )
  )
  const proposed =
    numberOffenses([
      ...reports.filter((r) => r.id !== report.id),
      {
        ...report,
        suspect_id: suspect,
        status: "Resolved",
        offense_confirmed: true,
      },
    ]).find((r) => r.id === report.id)?.offense_number || 1
  const suggestion = suggestedOffenseAction(proposed, policy)
  return (
    <>
      <Field label="Status">
        <SearchDropdown
          name="status"
          value={status}
          onValueChange={(value) => {
            setStatus(value)
            if (value !== "Resolved") setConfirmed(false)
          }}
          options={REPORT_STATUSES}
          searchPlaceholder="Search report statuses..."
        />
      </Field>
      <Field label="Link suspect to a student">
        <SearchDropdown
          name="suspect_id"
          value={suspect}
          onValueChange={(value) => {
            setSuspect(value)
            setConfirmed(false)
            setAction("")
          }}
          searchPlaceholder="Search students..."
          options={[
            { value: "", label: "Unidentified / external person" },
            ...students.map((s) => ({
              value: s.id,
              label: s.name + " / " + (s.schoolId || s.email),
            })),
          ]}
        />
      </Field>
      <Field label="Link victim to a student">
        <SearchDropdown
          name="victim_id"
          defaultValue={report.victim_id}
          searchPlaceholder="Search students..."
          options={[
            { value: "", label: "Unidentified / external person" },
            ...students.map((s) => ({
              value: s.id,
              label: s.name + " ? " + (s.schoolId || s.email),
            })),
          ]}
        />
      </Field>
      <div className="grid gap-3 rounded-lg border p-4 md:col-span-2">
        <h3 className="font-semibold">Prefect offense record</h3>
        <p className="text-xs text-muted-foreground">
          Pending and dismissed reports do not count as offenses. Confirm an
          offense after resolving the case. Closing all open cases clears the
          case hold automatically.
        </p>
        {suspect && (
          <>
            <p className="text-sm">
              This would be offense #{proposed} for {report.type}.
            </p>
            <p className="text-sm text-muted-foreground">
              Recommended action: {suggestion}
            </p>
          </>
        )}
        <label className="flex items-center gap-2 text-sm">
          <input
            name="offense_confirmed"
            type="checkbox"
            checked={confirmed}
            disabled={status !== "Resolved" || !suspect}
            onChange={(e) => setConfirmed(e.target.checked)}
          />{" "}
          Confirm this resolved case as an offense
        </label>
        <Field label="Disciplinary action taken">
          <textarea
            className={control + " min-h-20"}
            name="disciplinary_action"
            value={action}
            onChange={(e) => setAction(e.target.value)}
            required={confirmed}
            disabled={!confirmed}
            maxLength={1000}
            placeholder="Record the action actually taken under the school rules."
          />
        </Field>
        {confirmed && (
          <Button
            type="button"
            variant="outline"
            className="w-fit"
            onClick={() => setAction(suggestion)}
          >
            Use recommended action
          </Button>
        )}
        <h4 className="text-sm font-medium">
          Student&apos;s confirmed offense history
        </h4>
        {history.length ? (
          <ul className="grid gap-2 text-sm">
            {history.map((item) => (
              <li key={item.id}>
                <span className="font-medium">
                  {item.type} - offense #{item.offense_number}
                </span>
                <p>
                  {formatFullDate(item.occurred_at)}:{" "}
                  {item.disciplinary_action || "No action recorded"}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-muted-foreground">
            No previous confirmed offenses.
          </p>
        )}
      </div>
      <div className="md:col-span-2">
        <Field label="Review notes / resolution">
          <textarea
            className={`${control} min-h-24`}
            name="resolution"
            maxLength={3000}
            defaultValue={report.resolution}
          />
        </Field>
        <p className="mt-2 text-xs text-muted-foreground">
          Notes are visible to the reporter and assigned adviser. Linking a
          suspect applies open-case clearance checks.
        </p>
      </div>
    </>
  )
}
