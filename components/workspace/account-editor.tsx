"use client"

import { formatDateField } from "@/lib/date-format"
import { DisplayValue } from "@/components/ui/display-value"
import { useRef, useState, type FormEvent } from "react"
import { RecordSheet } from "@/components/workspace/record-sheet"
import { AccountFields } from "@/components/workspace/account-fields"
import { EditorMessages } from "@/components/workspace/editor"
import { AnimatedThemeToggler } from "@/components/layout/animated-theme-toggler"
import { schoolSectionLabel } from "@/components/workspace/school-helpers"
import { ACCESS_ROLES, type AccessRole } from "@/lib/access-control"
import {
  CircleUserRound,
  ChevronLeft,
  ChevronRight,
  Pencil,
  UserRound,
  MapPin,
  Home,
  Mail,
  Phone,
  CalendarDays,
} from "lucide-react"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { RegistrationStepper } from "@/components/common/registration-stepper"
import { Button } from "@/components/ui/button"
import { profileFields, profileSchema } from "@/lib/profile"
import { type Person, type WorkspaceData } from "@/lib/workspace"
const steps = [
  "Personal details",
  "Address",
  "School / account",
  "Emergency contact",
  "Review",
]
const address = new Set(["region", "province", "city", "barangay", "street"])
const fieldsAt = (step: number) =>
  profileFields.filter(({ key }) => {
    const contact = key.startsWith("mother_") || key.startsWith("father_")
    return step === 0
      ? !address.has(key) && !contact
      : step === 1
        ? address.has(key)
        : step === 3 && contact
  })
export function AccountEditor({
  person,
  data,
  module,
  busy,
  error,
  onClose,
  onSubmit,
}: {
  person: Person
  data: WorkspaceData
  module: string
  busy: boolean
  error: string
  onClose: () => void
  onSubmit: (
    event: FormEvent<HTMLFormElement>,
    serialize: (form: FormData) => Record<string, unknown>
  ) => Promise<void>
}) {
  const [step, setStep] = useState(0)
  const [validation, setValidation] = useState("")
  const [review, setReview] = useState<Record<string, string>>({})
  const [reviewSections, setReviewSections] = useState<string[]>([])
  const heading = useRef<HTMLHeadingElement>(null)
  function goTo(next: number) {
    setValidation("")
    setStep(next)
    requestAnimationFrame(() => heading.current?.focus())
  }
  function payload(form: FormData) {
    const profile = Object.fromEntries(
      profileFields.map(({ key }) => [key, String(form.get(key) || "")])
    )
    return {
      id: person.id,
      name: [
        profile.prefix,
        profile.first_name,
        profile.middle_name,
        profile.last_name,
        profile.suffix_name,
      ]
        .filter(Boolean)
        .join(" "),
      email: person.email,
      role: Number(form.get("role")),
      active: form.get("active") === "on",
      section_id: String(form.get("section_id") || ""),
      advisory_sections: form.getAll("advisory_sections"),
      profile,
    }
  }
  return (
    <RecordSheet
      title="Edit details"
      description="Complete the steps and review the account details before saving."
      busy={busy}
      onClose={onClose}
    >
      <Card className="relative shadow-lg">
        <div className="absolute top-2 right-2">
          <AnimatedThemeToggler />
        </div>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <CircleUserRound className="size-4" />
            Edit details
          </CardTitle>
          <CardDescription>
            Update the account information. Review your details before saving.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            noValidate
            className="grid gap-10"
            onSubmit={(event) => {
              event.preventDefault()
              if (busy) return
              const form = new FormData(event.currentTarget)
              const input = payload(form)
              const result = profileSchema.safeParse(input.profile)
              if (!result.success) {
                const issue = result.error.issues.find(
                  (issue) =>
                    step === 4 ||
                    fieldsAt(step).some((field) => field.key === issue.path[0])
                )
                if (issue) {
                  setValidation(String(issue.path[0]) + ": " + issue.message)
                  return
                }
              }
              if (step < 4) {
                setReviewSections(form.getAll("advisory_sections").map(String))
                setReview(
                  Object.fromEntries(
                    [...form.entries()].map(([key, value]) => [
                      key,
                      String(value),
                    ])
                  )
                )
                goTo(step + 1)
                return
              }
              void onSubmit(event, () => input)
            }}
          >
            <RegistrationStepper
              labels={steps}
              step={step + 1}
              onStepChange={(next) => goTo(next - 1)}
              busy={busy}
            />
            <h3 ref={heading} tabIndex={-1} className="sr-only outline-none">
              {steps[step]}
            </h3>
            {(validation || error) && (
              <EditorMessages error={validation || error} success="" />
            )}
            <fieldset disabled={busy} className="min-w-0">
              {[0, 1, 3].map((index) => (
                <div key={index} hidden={step !== index}>
                  <fieldset className="grid gap-4 rounded-xl border bg-card p-4 sm:p-5">
                    <legend className="px-2 text-sm font-semibold">
                      {index === 0
                        ? "Personal Information"
                        : index === 1
                          ? "Address Information"
                          : "Emergency Contact"}
                    </legend>
                    <p className="-mt-2 text-xs text-muted-foreground">
                      {index === 0
                        ? "Enter the details shown in your school records."
                        : index === 1
                          ? "Provide your current residential address."
                          : "Provide the contact details of your parents or emergency contacts."}
                    </p>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {fieldsAt(index).map((field) => {
                        const Icon =
                          field.key === "street"
                            ? Home
                            : address.has(field.key)
                              ? MapPin
                              : field.key.includes("email")
                                ? Mail
                                : field.key.includes("phone") ||
                                    field.key === "mobile_number"
                                  ? Phone
                                  : field.key === "birthday"
                                    ? CalendarDays
                                    : UserRound
                        return (
                          <label
                            key={field.key}
                            className={
                              "grid gap-1.5 text-xs font-medium" +
                              (field.key === "street" ? " sm:col-span-2" : "")
                            }
                          >
                            <span>
                              {field.label}
                              {"required" in field && field.required && (
                                <span className="ml-0.5 text-destructive">
                                  *
                                </span>
                              )}
                            </span>
                            <span className="relative">
                              <Icon
                                className="pointer-events-none absolute top-1/2 left-2.5 z-10 size-3.5 -translate-y-1/2 text-muted-foreground"
                                aria-hidden="true"
                              />
                              <Input
                                className="pl-8"
                                name={field.key}
                                type={"type" in field ? field.type : "text"}
                                maxLength={field.max}
                                defaultValue={person.profile?.[field.key] || ""}
                              />
                            </span>
                          </label>
                        )
                      })}
                    </div>
                  </fieldset>
                </div>
              ))}
              <div hidden={step !== 2}>
                <fieldset className="grid gap-4 rounded-xl border bg-card p-4 sm:p-5">
                  <legend className="px-2 text-sm font-semibold">
                    School and Account Information
                  </legend>
                  <p className="-mt-2 text-xs text-muted-foreground">
                    Review the school assignment and account settings.
                  </p>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <AccountFields
                      person={person}
                      data={data}
                      module={module}
                      defaultRole={person.role}
                      extendedDetails
                    />
                  </div>
                </fieldset>
              </div>
              {step === 4 && (
                <div className="grid gap-6">
                  {[0, 1, 3].map((index) => (
                    <section key={index} className="rounded-xl border p-4">
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <h4 className="text-base font-bold uppercase">
                          {steps[index]}
                        </h4>
                        <Button
                          type="button"
                          variant="secondary"
                          size="lg"
                          disabled={busy}
                          onClick={() => goTo(index)}
                        >
                          <Pencil />
                          Edit
                        </Button>
                      </div>
                      <dl className="grid gap-4 sm:grid-cols-2">
                        {fieldsAt(index).map(({ key, label }) => (
                          <div key={key}>
                            <dt className="text-xs text-muted-foreground">
                              {label}
                            </dt>
                            <dd className="break-words">
                              <DisplayValue value={formatDateField(key, review[key])} />
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </section>
                  ))}
                  <section className="rounded-xl border p-4">
                    <h4 className="mb-3 font-semibold">School / account</h4>
                    <p>{person.email}</p>
                    <p>
                      Role: {ACCESS_ROLES[Number(review.role) as AccessRole]}
                    </p>
                    <p>
                      {person.role === 5 ? "Student Number" : "Employee Number"}
                      : <DisplayValue value={person.schoolId} />
                    </p>
                    <p>
                      Status: {review.active === "on" ? "Active" : "Inactive"}
                    </p>
                    <p>
                      Section:{" "}
                      {schoolSectionLabel(data)(review.section_id) ||
                        [person.schoolLevel, person.yearLevel, person.section]
                          .filter(Boolean)
                          .join(" / ") ||
                        "Not assigned"}
                    </p>
                    <p>
                      Advisory sections:{" "}
                      {reviewSections
                        .map((id) => schoolSectionLabel(data)(id) || id)
                        .join(", ") || "None"}
                    </p>
                  </section>
                </div>
              )}
            </fieldset>
            <div className="flex flex-col-reverse items-stretch justify-between gap-3 sm:flex-row sm:items-center">
              <Button
                type="button"
                variant="ghost"
                size="lg"
                className="text-sm"
                disabled={busy}
                onClick={step ? () => goTo(step - 1) : onClose}
              >
                {step > 0 && <ChevronLeft />}
                {step ? "Back" : "Cancel"}
              </Button>
              <Button type="submit" size="lg" disabled={busy}>
                {busy ? "Saving?" : step === 4 ? "Save changes" : "Next"}
                {step < 4 && <ChevronRight />}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </RecordSheet>
  )
}
