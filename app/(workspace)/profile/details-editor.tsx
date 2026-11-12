"use client"
import { DisplayValue } from "@/components/ui/display-value"

import { useRef, useState, type FormEvent } from "react"
import {
  ChevronLeft,
  ChevronRight,
  CircleUserRound,
  UserRound,
  MapPin,
  Phone,
  Mail,
  CalendarDays,
  Pencil,
} from "lucide-react"
import { ScrollArea } from "@/components/ui/scroll-area"
import { RegistrationStepper } from "@/components/common/registration-stepper"
import { AnimatedThemeToggler } from "@/components/layout/animated-theme-toggler"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet"
import { EditorMessages } from "@/components/workspace/editor"
import { Input } from "@/components/ui/input"
import { SearchDropdown } from "@/components/ui/search-dropdown"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card"
import {
  profileFields,
  profileUpdateSchema,
  type ProfileDetails,
} from "@/lib/profile"
import { gradesBySchoolLevel } from "@/lib/registration"
import { type SchoolCatalog } from "@/lib/workspace"
import { cn } from "@/lib/utils"

const addressKeys = new Set([
  "region",
  "province",
  "city",
  "barangay",
  "street",
])
const steps = [
  "Personal details",
  "Address",
  "School information",
  "Emergency contact",
  "Review",
]
const fieldsForStep = (step: number) =>
  profileFields.filter(({ key }) => {
    const emergency = key.startsWith("mother_") || key.startsWith("father_")
    return step === 0
      ? !addressKeys.has(key) && !emergency
      : step === 1
        ? addressKeys.has(key)
        : step === 3 && emergency
  })

export function DetailsEditor({
  profile,
  catalog,
  today,
  busy,
  error,
  onClose,
  onSubmit,
}: {
  profile: ProfileDetails
  catalog: SchoolCatalog
  today: string
  busy: boolean
  error: string
  onClose: () => void
  onSubmit: (
    event: FormEvent<HTMLFormElement>,
    serialize: (form: FormData) => Record<string, unknown>
  ) => Promise<void>
}) {
  const [draft, setDraft] = useState(profile)
  const [step, setStep] = useState(0)
  const [validation, setValidation] = useState("")
  const heading = useRef<HTMLHeadingElement>(null)
  const managed = catalog.schoolLevels.length > 0
  const school = catalog.schoolLevels.find(
    (item) => item.active && item.name === draft.school_level
  )
  const years = catalog.yearLevels.filter(
    (item) => item.active && item.parent_id === school?.id
  )
  const year = years.find((item) => item.name === draft.grade)
  const sections = catalog.sections.filter(
    (item) => item.active && item.parent_id === year?.id
  )
  const schoolFields = [
    {
      key: "school_level",
      label: "School level",
      options: managed
        ? catalog.schoolLevels
            .filter((item) => item.active)
            .map((item) => item.name)
        : Object.keys(gradesBySchoolLevel),
      disabled: false,
    },
    {
      key: "grade",
      label: "Year level / Grade",
      options: managed
        ? years.map((item) => item.name)
        : [...(gradesBySchoolLevel[draft.school_level] ?? [])],
      disabled: !draft.school_level,
    },
    {
      key: "section",
      label: "Section",
      options: sections.map((item) => item.name),
      disabled: !draft.grade,
    },
  ] as const
  function goTo(next: number) {
    setValidation("")
    setStep(next)
    requestAnimationFrame(() => heading.current?.focus())
  }
  function payload() {
    const details = Object.fromEntries(
      profileFields.map(({ key }) => [key, draft[key]])
    )
    return {
      ...details,
      ...([draft.school_level, draft.grade, draft.section].some(Boolean)
        ? {
            school: {
              school_level: draft.school_level,
              grade: draft.grade,
              section: draft.section,
            },
          }
        : {}),
    }
  }
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose()
      }}
    >
      <SheetContent
        side="bottom"
        className="w-full max-w-none overflow-hidden rounded-none data-[side=bottom]:h-dvh data-[side=bottom]:data-[state=open]:slide-in-from-bottom-10"
        showCloseButton={!busy}
      >
        <SheetHeader className="mx-auto w-full max-w-5xl shrink-0 pr-14">
          <SheetTitle>Edit profile details</SheetTitle>
          <SheetDescription>
            Complete the steps and review your details before saving.
          </SheetDescription>
        </SheetHeader>
        <ScrollArea className="min-h-0 flex-1">
          <div className="mx-auto w-full max-w-5xl px-4 pb-6">
            <Card className="relative shadow-lg">
              <div className="absolute top-2 right-2">
                <AnimatedThemeToggler />
              </div>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <CircleUserRound className="size-4" />
                  Edit profile details
                </CardTitle>
                <CardDescription>
                  Update your information. You can review and edit your details
                  before saving.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  className="grid gap-10"
                  onSubmit={(event) => {
                    event.preventDefault()
                    if (busy) return
                    const result = profileUpdateSchema.safeParse(payload())
                    if (!result.success) {
                      const issue = result.error.issues.find(
                        (item) =>
                          step === 4 ||
                          (step === 2
                            ? item.path[0] === "school"
                            : fieldsForStep(step).some(
                                (field) => field.key === item.path[0]
                              ))
                      )
                      if (issue) {
                        setValidation(issue.message)
                        return
                      }
                    }
                    if (step < 4) {
                      goTo(step + 1)
                      return
                    }
                    void onSubmit(event, payload)
                  }}
                >
                  <RegistrationStepper
                    labels={steps}
                    step={step + 1}
                    onStepChange={(next) => goTo(next - 1)}
                    busy={busy}
                  />
                  <h3
                    ref={heading}
                    tabIndex={-1}
                    className="sr-only outline-none"
                  >
                    Step {step + 1} of {steps.length}: {steps[step]}
                  </h3>
                  {(validation || error) && (
                    <EditorMessages error={validation || error} success="" />
                  )}
                  <fieldset
                    disabled={busy}
                    className={cn(
                      "grid gap-4",
                      step !== 4 && "rounded-xl border bg-card p-4 sm:p-5"
                    )}
                  >
                    <legend className="px-2 text-sm font-semibold">
                      {steps[step]}
                    </legend>
                    <p className="-mt-2 text-xs text-muted-foreground">
                      {
                        [
                          "Enter the details shown in your school records.",
                          "Provide your current home address.",
                          "Tell us where you are currently enrolled.",
                          "Provide the contact details of your parents or emergency contacts.",
                          "Review your information before saving your changes.",
                        ][step]
                      }
                    </p>
                    <div
                      className={cn(
                        "grid gap-4",
                        step !== 4 && "sm:grid-cols-2 lg:grid-cols-3"
                      )}
                    >
                      {fieldsForStep(step).map((field) => {
                        const Icon = addressKeys.has(field.key)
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
                            className="grid gap-1.5 text-xs font-medium"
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
                                max={
                                  field.key === "birthday" ? today : undefined
                                }
                                required={"required" in field && field.required}
                                value={draft[field.key]}
                                onChange={(event) =>
                                  setDraft({
                                    ...draft,
                                    [field.key]: event.target.value,
                                  })
                                }
                                placeholder={
                                  field.key === "mobile_number"
                                    ? "+639XXXXXXXXX"
                                    : undefined
                                }
                              />
                            </span>
                          </label>
                        )
                      })}
                      {step === 2 && (
                        <>
                          {schoolFields.map((field) => (
                            <label
                              key={field.key}
                              className="grid gap-1.5 text-xs font-medium"
                            >
                              <span>{field.label}</span>
                              {field.key === "section" && !managed ? (
                                <Input
                                  value={draft.section}
                                  disabled={field.disabled}
                                  maxLength={120}
                                  onChange={(event) =>
                                    setDraft({
                                      ...draft,
                                      section: event.target.value,
                                    })
                                  }
                                />
                              ) : (
                                <SearchDropdown
                                  name={field.key}
                                  value={draft[field.key]}
                                  options={[...field.options]}
                                  placeholder={`Select ${field.label.toLowerCase()}`}
                                  searchPlaceholder={`Search ${field.label.toLowerCase()}...`}
                                  disabled={busy || field.disabled}
                                  onValueChange={(value) =>
                                    setDraft({
                                      ...draft,
                                      [field.key]: value,
                                      ...(field.key === "school_level"
                                        ? { grade: "", section: "" }
                                        : field.key === "grade"
                                          ? { section: "" }
                                          : {}),
                                    })
                                  }
                                />
                              )}
                            </label>
                          ))}
                        </>
                      )}
                      {step === 4 && (
                        <div className="grid gap-4">
                          <p className="text-sm text-muted-foreground">
                            Review your details before saving.
                          </p>
                          {steps.slice(0, 4).map((title, index) => (
                            <section
                              key={title}
                              className="rounded-xl border p-4"
                            >
                              <div className="mb-3 flex items-center justify-between">
                                <h4 className="text-base font-bold uppercase">
                                  {title}
                                </h4>
                                <Button
                                  type="button"
                                  variant="secondary"
                                  size="lg"
                                  className="text-sm"
                                  onClick={() => goTo(index)}
                                >
                                  <Pencil aria-hidden="true" /> Edit
                                </Button>
                              </div>
                              <dl className="grid gap-x-6 gap-y-6 sm:grid-cols-2">
                                {(index === 2
                                  ? schoolFields
                                  : fieldsForStep(index)
                                ).map((field) => (
                                  <div key={field.key}>
                                    <dt className="text-xs text-muted-foreground">
                                      {field.label}
                                    </dt>
                                    <dd className="text-sm font-medium break-words">
                                      <DisplayValue
                                        value={
                                          field.key === "birthday" &&
                                          draft.birthday
                                            ? new Intl.DateTimeFormat("en-US", {
                                                month: "long",
                                                day: "numeric",
                                                year: "numeric",
                                                timeZone: "UTC",
                                              }).format(
                                                new Date(
                                                  `${draft.birthday}T00:00:00Z`
                                                )
                                              )
                                            : draft[field.key]
                                        }
                                      />
                                    </dd>
                                  </div>
                                ))}
                              </dl>
                            </section>
                          ))}
                        </div>
                      )}
                    </div>
                  </fieldset>
                  <div className="flex flex-col-reverse items-stretch justify-between gap-3 sm:flex-row sm:items-center">
                    <Button
                      type="button"
                      variant="ghost"
                      size="lg"
                      className="text-sm"
                      disabled={busy}
                      onClick={() => (step ? goTo(step - 1) : onClose())}
                    >
                      {step ? (
                        <>
                          <ChevronLeft /> Back
                        </>
                      ) : (
                        "Cancel"
                      )}
                    </Button>
                    <Button
                      type="submit"
                      size="lg"
                      className="text-sm"
                      disabled={busy}
                    >
                      {busy ? (
                        "Saving…"
                      ) : step === 4 ? (
                        "Save changes"
                      ) : (
                        <>
                          Next <ChevronRight />
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  )
}
