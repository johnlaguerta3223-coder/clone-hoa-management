"use client"

import { createContext, useContext, useRef, useState } from "react"
import Link from "next/link"
import { RegistrationStepper } from "@/components/common/registration-stepper"
import { RegistrationTerms } from "@/components/common/registration-terms"
import { format, isValid, parseISO, subYears } from "date-fns"
import {
  AtSign,
  Badge,
  CalendarDays,
  CheckCircle2,
  CircleUserRound,
  Eye,
  EyeOff,
  Home,
  IdCard,
  LockKeyhole,
  LoaderCircle,
  MapPin,
  Mail,
  MailCheck,
  Phone,
  Pencil,
  Rows3,
  ShieldCheck,
  UserRound,
  type LucideIcon,
  ChevronRight,
  ChevronLeft,
} from "lucide-react"

import { Button, buttonVariants } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { SearchDropdown } from "@/components/ui/search-dropdown"
import { useAddressOptions } from "@/hooks/use-address-options"
import { useRegistration } from "@/hooks/use-registration"
import { useSchoolCatalog } from "@/hooks/use-school-catalog"
import { cn } from "@/lib/utils"
import type { RegistrationDraft } from "@/services/registration-service"
import { AnimatedThemeToggler } from "@/components/layout/animated-theme-toggler"

type Draft = RegistrationDraft

const ValidationContext = createContext(false)

const STEPS = ["Personal", "Address", "School", "Account", "Review"] as const
const OTHER_OPTION = "Other"
const SUFFIXES = ["Jr.", "Sr.", "II", "III", "IV", "V"]
const GENDERS = ["Female", "Male", "Non-binary", "Prefer not to say", "Other"]
const RELIGIONS = [
  "Roman Catholic",
  "Christian",
  "Islam",
  "Iglesia ni Cristo",
  "Buddhism",
  "Hinduism",
  "No religion",
  "Prefer not to say",
  "Other",
]
const SCHOOL_LEVELS = ["Junior High School", "Senior High School", "College"]
const GRADES: Record<string, readonly string[]> = {
  "Junior High School": ["Grade 7", "Grade 8", "Grade 9", "Grade 10"],
  "Senior High School": ["Grade 11", "Grade 12"],
  College: [
    "1st Year College",
    "2nd Year College",
    "3rd Year College",
    "4th Year College",
    "5th Year College",
  ],
}

function formatFullDate(value: string) {
  if (!value) return ""
  const date = parseISO(value)
  return isValid(date) ? format(date, "MMMM d, yyyy") : value
}

function TextField({
  label,
  name,
  draft,
  onChange,
  icon: Icon,
  required = true,
  className,
  ...props
}: {
  label: string
  name: keyof Draft
  draft: Draft
  onChange: (name: keyof Draft, value: string) => void
  icon: LucideIcon
  required?: boolean
} & Omit<React.ComponentProps<typeof Input>, "name" | "value" | "onChange">) {
  const showValidation = useContext(ValidationContext)
  const value = (draft[name] ?? "").trim()
  let validationMessage = ""

  if (showValidation && required && !value) {
    validationMessage = `${label} is required.`
  } else if (
    showValidation &&
    props.type === "email" &&
    value &&
    !/^[^\s@]+@[^\s@]+$/.test(value)
  ) {
    validationMessage = "Enter a valid email address."
  } else if (
    showValidation &&
    props.minLength &&
    value.length < props.minLength
  ) {
    validationMessage = `${label} must contain at least ${props.minLength} characters.`
  }

  const invalid = Boolean(validationMessage)

  return (
    <label className={cn("grid gap-1.5 text-xs font-medium", className)}>
      <span>
        {label}
        {required && <span className="ml-0.5 text-destructive">*</span>}
      </span>
      <span className="relative">
        <Icon
          className="pointer-events-none absolute top-1/2 left-2.5 z-10 size-3.5 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          {...props}
          className={cn(
            "pl-8",
            invalid &&
              "border-destructive/50 focus-visible:border-destructive focus-visible:ring-destructive/20"
          )}
          aria-invalid={invalid || undefined}
          name={name}
          value={draft[name] ?? ""}
          onChange={(event) => onChange(name, event.target.value)}
          required={required}
        />
      </span>
      {validationMessage && (
        <span className="text-[11px] font-normal text-destructive" role="alert">
          {validationMessage}
        </span>
      )}
    </label>
  )
}

function SuffixField({
  draft,
  onChange,
}: {
  draft: Draft
  onChange: (name: keyof Draft, value: string) => void
}) {
  const [custom, setCustom] = useState(
    Boolean(draft.suffix_name && !SUFFIXES.includes(draft.suffix_name))
  )

  return (
    <div
      className={`${custom ? "lg:col-span-2" : "lg:col-span-1"} grid content-start gap-1.5 text-xs font-medium`}
    >
      <div
        aria-hidden="true"
        className={`${custom ? "lg:grid-cols-2" : "lg:grid-cols-1"} grid gap-4`}
      >
        <div className="grid content-start gap-1.5">
          <label htmlFor="registration-suffix">Suffix</label>
          <SearchDropdown
            id="registration-suffix"
            name="suffix_selection"
            value={custom ? "Others" : draft.suffix_name || ""}
            options={["None", ...SUFFIXES, "Others"]}
            placeholder="Optional"
            searchPlaceholder="Search suffix"
            onValueChange={(value) => {
              setCustom(value === "Others")
              onChange(
                "suffix_name",
                value === "Others" || value === "None" ? "" : value
              )
            }}
          />
        </div>
        {custom && (
          <TextField
            icon={Badge}
            label="Specify Suffix"
            name="suffix_name"
            draft={draft}
            onChange={onChange}
            required={false}
            placeholder="Enter suffix"
            maxLength={40}
          />
        )}
      </div>
    </div>
  )
}

function MobileNumberField({
  draft,
  onChange,
}: {
  draft: Draft
  onChange: (name: keyof Draft, value: string) => void
}) {
  const showValidation = useContext(ValidationContext)
  const invalid = showValidation && !/^9\d{9}$/.test(draft.mobile_number)
  const validationMessage = !draft.mobile_number
    ? "Contact Number is required."
    : "Enter 10 digits beginning with 9."

  function updateMobileNumber(value: string) {
    let digits = value.replace(/\D/g, "")
    if (digits.startsWith("63")) digits = digits.slice(2)
    if (digits.startsWith("0")) digits = digits.slice(1)
    onChange("mobile_number", digits.slice(0, 10))
  }

  return (
    <label className="grid gap-1.5 text-xs font-medium">
      <span>
        Contact Number<span className="ml-0.5 text-destructive">*</span>
      </span>
      <span className="relative">
        <Phone
          className="pointer-events-none absolute top-1/2 left-2.5 z-10 size-3.5 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <span
          className="pointer-events-none absolute top-1/2 left-8 z-10 -translate-y-1/2 text-xs text-foreground"
          aria-hidden="true"
        >
          +63
        </span>
        <Input
          className={cn(
            "pl-14",
            invalid &&
              "border-destructive/50 focus-visible:border-destructive focus-visible:ring-destructive/20"
          )}
          aria-label="Philippine mobile number after plus sixty-three"
          aria-invalid={invalid || undefined}
          name="mobile_number"
          value={draft.mobile_number}
          onChange={(event) => updateMobileNumber(event.target.value)}
          type="tel"
          inputMode="numeric"
          placeholder="9XXXXXXXXX"
          pattern="9\d{9}"
          maxLength={10}
          autoComplete="tel"
          required
        />
      </span>
      {invalid && (
        <span className="text-[11px] font-normal text-destructive" role="alert">
          {validationMessage}
        </span>
      )}
    </label>
  )
}

function PasswordField({
  label,
  name,
  draft,
  onChange,
  externalError = "",
}: {
  label: string
  name: "password" | "confirm_password"
  draft: Draft
  onChange: (name: keyof Draft, value: string) => void
  externalError?: string
}) {
  const [visible, setVisible] = useState(false)
  const showValidation = useContext(ValidationContext)
  const value = draft[name].trim()
  const validationMessage = externalError
    ? externalError
    : showValidation && !value
      ? `${label} is required.`
      : showValidation && value.length < 8
        ? `${label} must contain at least 8 characters.`
        : ""
  const invalid = Boolean(validationMessage)

  return (
    <label className="grid gap-1.5 text-xs font-medium">
      <span>
        {label}
        <span className="ml-0.5 text-destructive">*</span>
      </span>
      <span className="relative">
        <LockKeyhole
          className="pointer-events-none absolute top-1/2 left-2.5 z-10 size-3.5 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          className={cn(
            "pr-8 pl-8",
            invalid &&
              "border-destructive/50 focus-visible:border-destructive focus-visible:ring-destructive/20"
          )}
          aria-invalid={invalid || undefined}
          name={name}
          value={draft[name]}
          onChange={(event) => onChange(name, event.target.value)}
          type={visible ? "text" : "password"}
          minLength={8}
          maxLength={128}
          autoComplete="new-password"
          required
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          className="absolute top-1/2 right-2.5 z-10 flex -translate-y-1/2 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
          aria-label={
            visible
              ? `Hide ${label.toLowerCase()}`
              : `Show ${label.toLowerCase()}`
          }
          aria-pressed={visible}
        >
          {visible ? (
            <EyeOff className="size-3.5" aria-hidden="true" />
          ) : (
            <Eye className="size-3.5" aria-hidden="true" />
          )}
        </button>
      </span>
      {validationMessage && (
        <span className="text-[11px] font-normal text-destructive" role="alert">
          {validationMessage}
        </span>
      )}
    </label>
  )
}

function SearchField({
  label,
  name,
  draft,
  options,
  onChange,
  onValueChange,
  disabled = false,
  loading = false,
}: {
  label: string
  name: keyof Draft
  draft: Draft
  options: readonly string[]
  onChange: (name: keyof Draft, value: string) => void
  onValueChange?: (value: string) => void
  disabled?: boolean
  loading?: boolean
}) {
  const showValidation = useContext(ValidationContext)
  const invalid = showValidation && !disabled && !(draft[name] ?? "").trim()

  return (
    <div className="grid gap-1.5 text-xs font-medium">
      <span>
        {label}
        <span className="ml-0.5 text-destructive">*</span>
      </span>
      <SearchDropdown
        name={name}
        value={draft[name] ?? ""}
        options={options}
        placeholder={
          loading
            ? `Loading ${label.toLowerCase()}...`
            : `Select ${label.toLowerCase()}`
        }
        searchPlaceholder={`Search ${label.toLowerCase()}`}
        onValueChange={(value) =>
          onValueChange ? onValueChange(value) : onChange(name, value)
        }
        invalid={invalid}
        disabled={disabled || loading}
        required
      />
      {invalid && (
        <span className="text-[11px] font-normal text-destructive" role="alert">
          {label} is required.
        </span>
      )}
    </div>
  )
}

function BirthdayPicker({
  draft,
  onChange,
}: {
  draft: Draft
  onChange: (name: keyof Draft, value: string) => void
}) {
  const [open, setOpen] = useState(false)
  const showValidation = useContext(ValidationContext)
  const parsedDate = draft.birthday ? parseISO(draft.birthday) : undefined
  const selectedDate =
    parsedDate && isValid(parsedDate) ? parsedDate : undefined
  const today = new Date()
  const latestBirthday = subYears(today, 6)
  const invalid =
    showValidation && (!selectedDate || selectedDate > latestBirthday)
  const earliestDate = new Date(today.getFullYear() - 100, 0, 1)
  const initialMonth = selectedDate ?? new Date(today.getFullYear() - 15, 0, 1)

  return (
    <div className="grid gap-1.5 text-xs font-medium">
      <span>
        Birthday<span className="ml-0.5 text-destructive">*</span>
      </span>
      <input
        className="sr-only"
        type="date"
        name="birthday"
        max={format(latestBirthday, "yyyy-MM-dd")}
        value={draft.birthday}
        onChange={() => undefined}
        onInvalid={(event) => event.preventDefault()}
        tabIndex={-1}
        required
      />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          type="button"
          aria-label="Choose birthday"
          aria-invalid={invalid || undefined}
          className={cn(
            "relative flex h-7 w-full items-center rounded-md border border-input bg-input/20 pr-8 pl-8 text-left text-xs transition-colors outline-none hover:bg-input/30 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 dark:bg-input/30",
            !selectedDate && "text-muted-foreground",
            invalid &&
              "border-destructive/50 focus-visible:border-destructive focus-visible:ring-destructive/20"
          )}
        >
          <CalendarDays
            className="pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground"
            aria-hidden="true"
          />
          {selectedDate
            ? format(selectedDate, "MMMM d, yyyy")
            : "Select birthday"}
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-0">
          <Calendar
            mode="single"
            selected={selectedDate}
            defaultMonth={initialMonth}
            startMonth={earliestDate}
            endMonth={latestBirthday}
            disabled={{ after: latestBirthday }}
            captionLayout="dropdown"
            onSelect={(date) => {
              if (!date || date > latestBirthday) return
              onChange("birthday", format(date, "yyyy-MM-dd"))
              setOpen(false)
            }}
          />
        </PopoverContent>
      </Popover>
      {invalid && (
        <span className="text-[11px] font-normal text-destructive" role="alert">
          {selectedDate
            ? "You must be at least 6 years old to register."
            : "Birthday is required."}
        </span>
      )}
    </div>
  )
}

function FormSection({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <fieldset className="grid gap-4 rounded-xl border bg-card p-4 sm:p-5">
      <legend className="px-2 text-sm font-semibold">{title}</legend>
      <p className="-mt-2 text-xs text-muted-foreground">{description}</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
    </fieldset>
  )
}

function ReviewGroup({
  title,
  step,
  onEdit,
  items,
}: {
  title: string
  step: number
  onEdit: (step: number) => void
  items: Array<[string, string]>
}) {
  return (
    <section className="rounded-xl border p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-base font-bold uppercase">{title}</h3>
        <Button
          type="button"
          variant="secondary"
          size="lg"
          className="text-sm"
          onClick={() => onEdit(step)}
        >
          <Pencil aria-hidden="true" />
          Edit
        </Button>
      </div>
      <dl className="grid gap-x-6 gap-y-6 sm:grid-cols-2">
        {items.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="text-sm font-medium break-words">{value || "—"}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function OtpInput({
  value,
  onChange,
  disabled,
}: {
  value: string[]
  onChange: (value: string[]) => void
  disabled?: boolean
}) {
  const inputReferences = useRef<Array<HTMLInputElement | null>>([])
  function updateDigit(index: number, rawValue: string) {
    const digit = rawValue.replace(/\D/g, "").slice(-1)
    const nextValue = [...value]
    nextValue[index] = digit
    onChange(nextValue)
    if (digit && index < 5) inputReferences.current[index + 1]?.focus()
  }
  return (
    <div
      className="flex justify-center gap-2"
      onPaste={(event) => {
        const pastedCode = event.clipboardData
          .getData("text")
          .replace(/\D/g, "")
          .slice(0, 6)
        if (!pastedCode) return
        event.preventDefault()
        onChange(
          Array.from({ length: 6 }, (_, index) => pastedCode[index] ?? "")
        )
        inputReferences.current[Math.min(pastedCode.length, 5)]?.focus()
      }}
    >
      {value.map((digit, index) => (
        <input
          key={index}
          ref={(element) => {
            inputReferences.current[index] = element
          }}
          value={digit}
          onChange={(event) => updateDigit(index, event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Backspace" && !value[index] && index > 0)
              inputReferences.current[index - 1]?.focus()
          }}
          aria-label={`Verification code digit ${index + 1}`}
          autoComplete={index === 0 ? "one-time-code" : "off"}
          autoFocus={index === 0}
          className="size-10 rounded-lg border border-input bg-background text-center text-lg font-semibold transition outline-none focus:border-ring focus:ring-2 focus:ring-ring/30 sm:size-12"
          disabled={disabled}
          inputMode="numeric"
          maxLength={1}
          pattern="[0-9]"
          type="text"
        />
      ))}
    </div>
  )
}

export function RegistrationForm({
  onCreate,
  accountLabel = "Student",
  schoolContent,
  schoolReview,
  identifierLabel = "Student Number",
}: {
  onCreate?: (draft: Draft) => Promise<void>
  identifierLabel?: string
  accountLabel?: string
  schoolContent?: React.ReactNode
  schoolReview?: Array<[string, string]>
}) {
  const { options: schoolOptions, error: schoolOptionsError } =
    useSchoolCatalog()
  const {
    changeEmail,
    cooldown,
    draft,
    error,
    goToStep,
    handleFormSubmit,
    handleResend,
    handleVerify,
    isSending,
    isVerifying,
    otp,
    setOtp,
    stage,
    step,
    updateDraft,
  } = useRegistration(onCreate)
  const {
    addressError,
    barangays,
    cities,
    isLoading: isAddressLoading,
    provinces,
    regions,
    selectBarangay,
    selectCity,
    selectProvince,
    selectRegion,
  } = useAddressOptions(updateDraft)
  const [showValidation, setShowValidation] = useState(false)

  function changeStep(nextStep: number) {
    setShowValidation(false)
    goToStep(nextStep)
  }

  function returnToAccountStep() {
    setShowValidation(false)
    changeEmail()
  }

  if (stage === "success")
    return (
      <Card className="mx-auto max-w-lg border-primary/20 text-center shadow-lg">
        <CardContent className="grid justify-items-center gap-5 py-10">
          <span className="grid size-16 place-items-center rounded-full bg-primary/10 text-primary">
            <CheckCircle2 className="size-9" aria-hidden="true" />
          </span>
          <div className="grid gap-2">
            <h1 className="text-2xl font-semibold">
              Account created successfully
            </h1>
            <p className="text-sm text-muted-foreground">
              Your role 5 Student account is verified and ready.
            </p>
          </div>
          <Link
            href="/login"
            className={cn(buttonVariants({ size: "lg" }), "mt-2")}
          >
            Continue to Sign In
          </Link>
        </CardContent>
      </Card>
    )

  if (stage === "verify")
    return (
      <Card className="mx-auto max-w-lg border-primary/20 shadow-lg">
        <CardHeader className="items-center text-center">
          <span className="mb-2 grid size-14 place-items-center rounded-full bg-primary/10 text-primary">
            <MailCheck className="size-7" aria-hidden="true" />
          </span>
          <CardTitle className="text-xl">Verify your email</CardTitle>
          <CardDescription>
            We sent a 6-digit verification code to{" "}
            <strong className="text-foreground">{draft.email}</strong>.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid gap-6" onSubmit={handleVerify}>
            <OtpInput value={otp} onChange={setOtp} disabled={isVerifying} />
            {error && (
              <p
                className="rounded-md bg-destructive/10 px-3 py-2 text-center text-xs text-destructive"
                role="alert"
              >
                {error}
              </p>
            )}
            <Button className="h-10" type="submit" disabled={isVerifying}>
              {isVerifying ? (
                <>
                  <LoaderCircle className="animate-spin" aria-hidden="true" />
                  Verifying...
                </>
              ) : (
                <>
                  <ShieldCheck aria-hidden="true" />
                  Verify &amp; Create Account
                </>
              )}
            </Button>
            <div className="flex flex-col items-center justify-center gap-2 text-xs sm:flex-row sm:gap-4">
              <Button
                type="button"
                variant="link"
                disabled={cooldown > 0 || isSending}
                onClick={handleResend}
              >
                {isSending
                  ? "Sending..."
                  : cooldown > 0
                    ? `Resend code in ${cooldown}s`
                    : "Resend code"}
              </Button>
              <Button
                type="button"
                variant="link"
                disabled={isVerifying || isSending}
                onClick={returnToAccountStep}
              >
                Change email
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    )

  return (
    <Card className="relative shadow-lg">
      <div className="absolute top-2 right-2">
        <AnimatedThemeToggler />
      </div>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          <CircleUserRound className="size-4" />
          {onCreate ? `Add ${accountLabel}` : "Register Student Account"}
        </CardTitle>
        <CardDescription>
          Complete all form fields to create your account. You can review and
          edit your information before submission.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-10">
        <RegistrationStepper
          labels={STEPS}
          step={step}
          onStepChange={changeStep}
          busy={isSending}
        />
        <ValidationContext.Provider value={showValidation}>
          <form
            className="grid gap-10"
            onInvalidCapture={() => setShowValidation(true)}
            onSubmit={(event) => {
              setShowValidation(false)
              void handleFormSubmit(event)
            }}
          >
            {step === 1 && (
              <div className="grid gap-4">
                <FormSection
                  title="Personal Information"
                  description="Enter the details shown in your school records."
                >
                  <TextField
                    icon={IdCard}
                    label={identifierLabel}
                    name="school_id_number"
                    draft={draft}
                    onChange={updateDraft}
                    maxLength={50}
                  />
                  <TextField
                    icon={UserRound}
                    label="First Name"
                    name="first_name"
                    draft={draft}
                    onChange={updateDraft}
                    maxLength={60}
                    autoComplete="given-name"
                  />
                  <TextField
                    icon={UserRound}
                    label="Middle Name"
                    name="middle_name"
                    draft={draft}
                    onChange={updateDraft}
                    required={false}
                    placeholder="Optional"
                    maxLength={40}
                    autoComplete="additional-name"
                  />
                  <TextField
                    icon={UserRound}
                    label="Last Name"
                    name="last_name"
                    draft={draft}
                    onChange={updateDraft}
                    maxLength={60}
                    autoComplete="family-name"
                  />
                  <SuffixField draft={draft} onChange={updateDraft} />
                  <TextField
                    icon={Badge}
                    label="Prefix"
                    name="prefix"
                    draft={draft}
                    onChange={updateDraft}
                    required={false}
                    placeholder="Optional"
                    maxLength={40}
                  />
                  <SearchField
                    label="Gender"
                    name="gender"
                    draft={draft}
                    options={GENDERS}
                    onChange={updateDraft}
                  />
                  {draft.gender === "Other" && (
                    <TextField
                      icon={CircleUserRound}
                      label="Specify Gender"
                      name="gender_other"
                      draft={draft}
                      onChange={updateDraft}
                      maxLength={40}
                    />
                  )}
                  <SearchField
                    label="Religion"
                    name="religion"
                    draft={draft}
                    options={RELIGIONS}
                    onChange={updateDraft}
                  />
                  {draft.religion === "Other" && (
                    <TextField
                      icon={AtSign}
                      label="Specify Religion"
                      name="religion_other"
                      draft={draft}
                      onChange={updateDraft}
                      maxLength={80}
                    />
                  )}
                  <BirthdayPicker draft={draft} onChange={updateDraft} />
                  <MobileNumberField draft={draft} onChange={updateDraft} />
                </FormSection>
                {!schoolContent && (
                  <FormSection
                    title="Emergency Contact"
                    description="Provide your mother's name, phone number, and email. Your father's details and both parents' occupations are optional."
                  >
                    {(["mother", "father"] as const).map((parent) => {
                      const label = parent === "mother" ? "Mother" : "Father"
                      return (
                        <div
                          key={parent}
                          className="col-span-full grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
                        >
                          <TextField
                            icon={UserRound}
                            label={`${label}'s Name${parent === "father" ? " (Optional)" : ""}`}
                            name={`${parent}_name`}
                            required={parent === "mother"}
                            draft={draft}
                            onChange={updateDraft}
                            maxLength={100}
                          />
                          <TextField
                            icon={Phone}
                            label={`${label}'s Phone Number${parent === "father" ? " (Optional)" : ""}`}
                            name={`${parent}_phone_number`}
                            draft={draft}
                            onChange={updateDraft}
                            type="tel"
                            required={parent === "mother"}
                            minLength={7}
                            maxLength={25}
                            pattern={"[+0-9][0-9 ()\\-]{6,24}"}
                          />
                          <TextField
                            icon={Badge}
                            label={`${label}'s Occupation (Optional)`}
                            name={`${parent}_occupation`}
                            draft={draft}
                            onChange={updateDraft}
                            maxLength={100}
                            required={false}
                            placeholder="Optional"
                          />
                          <TextField
                            icon={Mail}
                            label={`${label}'s Email${parent === "father" ? " (Optional)" : ""}`}
                            name={`${parent}_email`}
                            draft={draft}
                            onChange={updateDraft}
                            type="email"
                            maxLength={254}
                            required={parent === "mother"}
                            placeholder={
                              parent === "mother"
                                ? "Enter mother's email"
                                : "Optional"
                            }
                          />
                        </div>
                      )
                    })}
                  </FormSection>
                )}
              </div>
            )}

            {step === 2 && (
              <FormSection
                title="Address Information"
                description="Provide your current residential address."
              >
                <SearchField
                  label="Region"
                  name="region"
                  draft={draft}
                  options={[...regions, OTHER_OPTION]}
                  onChange={updateDraft}
                  onValueChange={selectRegion}
                  loading={isAddressLoading("regions")}
                />
                {draft.region === OTHER_OPTION && (
                  <TextField
                    icon={MapPin}
                    label="Specify Region"
                    name="region_other"
                    draft={draft}
                    onChange={updateDraft}
                    maxLength={100}
                  />
                )}
                <SearchField
                  label="Province"
                  name="province"
                  draft={draft}
                  options={[...provinces, OTHER_OPTION]}
                  onChange={updateDraft}
                  onValueChange={selectProvince}
                  disabled={!draft.region}
                  loading={isAddressLoading("provinces")}
                />
                {draft.province === OTHER_OPTION && (
                  <TextField
                    icon={MapPin}
                    label="Specify Province"
                    name="province_other"
                    draft={draft}
                    onChange={updateDraft}
                    maxLength={100}
                  />
                )}
                <SearchField
                  label="City / Municipality"
                  name="city"
                  draft={draft}
                  options={[...cities, OTHER_OPTION]}
                  onChange={updateDraft}
                  onValueChange={selectCity}
                  disabled={!draft.province}
                  loading={isAddressLoading("cities")}
                />
                {draft.city === OTHER_OPTION && (
                  <TextField
                    icon={MapPin}
                    label="Specify City / Municipality"
                    name="city_other"
                    draft={draft}
                    onChange={updateDraft}
                    maxLength={100}
                  />
                )}
                <SearchField
                  label="Barangay"
                  name="barangay"
                  draft={draft}
                  options={[...barangays, OTHER_OPTION]}
                  onChange={updateDraft}
                  onValueChange={selectBarangay}
                  disabled={!draft.city}
                  loading={isAddressLoading("barangays")}
                />
                {draft.barangay === OTHER_OPTION && (
                  <TextField
                    icon={MapPin}
                    label="Specify Barangay"
                    name="barangay_other"
                    draft={draft}
                    onChange={updateDraft}
                    maxLength={100}
                  />
                )}
                <TextField
                  icon={Home}
                  className="sm:col-span-2"
                  label="Street / House Number"
                  name="street"
                  draft={draft}
                  onChange={updateDraft}
                  maxLength={150}
                  autoComplete="street-address"
                />
                {addressError && (
                  <p
                    className="text-xs text-destructive sm:col-span-2 lg:col-span-3"
                    role="alert"
                  >
                    {addressError}
                  </p>
                )}
              </FormSection>
            )}

            {step === 3 &&
              (schoolContent ?? (
                <FormSection
                  title="School Information"
                  description="Tell us where you are currently enrolled."
                >
                  <SearchField
                    label="School Level"
                    name="school_level"
                    draft={draft}
                    options={
                      schoolOptions?.managed
                        ? schoolOptions.catalog.schoolLevels.map((s) => s.name)
                        : SCHOOL_LEVELS
                    }
                    disabled={!schoolOptions}
                    onChange={updateDraft}
                  />
                  <SearchField
                    label="Year Level"
                    name="grade"
                    draft={draft}
                    options={
                      schoolOptions?.managed
                        ? schoolOptions.catalog.yearLevels
                            .filter((y) =>
                              schoolOptions.catalog.schoolLevels.some(
                                (s) =>
                                  s.id === y.parent_id &&
                                  s.name === draft.school_level
                              )
                            )
                            .map((y) => y.name)
                        : (GRADES[draft.school_level] ?? [])
                    }
                    onChange={updateDraft}
                    disabled={!draft.school_level}
                  />
                  {schoolOptions?.managed ? (
                    <SearchField
                      label="Section"
                      name="section"
                      draft={draft}
                      onChange={updateDraft}
                      options={schoolOptions.catalog.sections
                        .filter((section) =>
                          schoolOptions.catalog.yearLevels.some(
                            (year) =>
                              year.id === section.parent_id &&
                              year.name === draft.grade &&
                              schoolOptions.catalog.schoolLevels.some(
                                (school) =>
                                  school.id === year.parent_id &&
                                  school.name === draft.school_level
                              )
                          )
                        )
                        .map((s) => s.name)}
                      disabled={!draft.grade}
                    />
                  ) : (
                    <TextField
                      icon={Rows3}
                      label="Section"
                      name="section"
                      draft={draft}
                      onChange={updateDraft}
                      maxLength={50}
                    />
                  )}
                  {!schoolOptions && (
                    <p
                      role={schoolOptionsError ? "alert" : "status"}
                      className="text-sm text-muted-foreground"
                    >
                      {schoolOptionsError || "Loading school choices…"}
                    </p>
                  )}
                </FormSection>
              ))}

            {step === 4 && (
              <FormSection
                title="Account Information"
                description="Use an email address you can access now."
              >
                <TextField
                  icon={Mail}
                  label="Email"
                  name="email"
                  draft={draft}
                  onChange={updateDraft}
                  type="email"
                  autoComplete="email"
                  placeholder="account@gmail.com"
                />
                <PasswordField
                  label="Password"
                  name="password"
                  draft={draft}
                  onChange={updateDraft}
                />
                <PasswordField
                  label="Confirm Password"
                  name="confirm_password"
                  draft={draft}
                  onChange={updateDraft}
                  externalError={
                    error === "Passwords do not match." ? error : undefined
                  }
                />
              </FormSection>
            )}

            {step === 5 && (
              <div className="grid gap-4">
                <div className="border-l-3 border-primary bg-primary/10 p-4">
                  <h2 className="text-sm font-semibold">
                    Double-check your information
                  </h2>
                  <p className="mt-1 text-xs">
                    Review every detail before we send your email verification
                    code.
                  </p>
                </div>
                <ReviewGroup
                  title="Personal"
                  step={1}
                  onEdit={changeStep}
                  items={[
                    [identifierLabel, draft.school_id_number],
                    [
                      "Full name",
                      [
                        draft.prefix,
                        draft.first_name,
                        draft.middle_name,
                        draft.last_name,
                        draft.suffix_name,
                      ]
                        .filter(Boolean)
                        .join(" "),
                    ],
                    [
                      "Gender",
                      draft.gender === "Other"
                        ? draft.gender_other
                        : draft.gender,
                    ],
                    [
                      "Religion",
                      draft.religion === "Other"
                        ? draft.religion_other
                        : draft.religion,
                    ],
                    ["Birthday", formatFullDate(draft.birthday)],
                    [
                      "Contact number",
                      draft.mobile_number ? `+63${draft.mobile_number}` : "",
                    ],
                  ]}
                />
                {!schoolContent && (
                  <ReviewGroup
                    title="Emergency Contact"
                    step={1}
                    onEdit={changeStep}
                    items={[
                      ["Mother's name", draft.mother_name],
                      ["Mother's email", draft.mother_email],
                      ["Mother's phone number", draft.mother_phone_number],
                      ["Mother's occupation", draft.mother_occupation],
                      ["Father's name", draft.father_name],
                      ["Father's email", draft.father_email],
                      ["Father's phone number", draft.father_phone_number],
                      ["Father's occupation", draft.father_occupation],
                    ]}
                  />
                )}
                <ReviewGroup
                  title="Address"
                  step={2}
                  onEdit={changeStep}
                  items={[
                    [
                      "Region",
                      draft.region === OTHER_OPTION
                        ? draft.region_other
                        : draft.region,
                    ],
                    [
                      "Province",
                      draft.province === OTHER_OPTION
                        ? draft.province_other
                        : draft.province,
                    ],
                    [
                      "City / Municipality",
                      draft.city === OTHER_OPTION
                        ? draft.city_other
                        : draft.city,
                    ],
                    [
                      "Barangay",
                      draft.barangay === OTHER_OPTION
                        ? draft.barangay_other
                        : draft.barangay,
                    ],
                    ["Street / House Number", draft.street],
                  ]}
                />
                <ReviewGroup
                  title="School"
                  step={3}
                  onEdit={changeStep}
                  items={
                    schoolReview ?? [
                      ["School Level", draft.school_level],
                      ["Year Level", draft.grade],
                      ["Section", draft.section],
                    ]
                  }
                />
                <ReviewGroup
                  title="Account"
                  step={4}
                  onEdit={changeStep}
                  items={[
                    ["Email", draft.email],
                    ["Password", "••••••••"],
                  ]}
                />
              </div>
            )}

            {error && (
              <p
                className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
                role="alert"
              >
                {error}
              </p>
            )}
            {step === 5 && !onCreate && (
              <RegistrationTerms
                acceptedVersion={draft.terms_version ?? ""}
                onAccept={(version) => updateDraft("terms_version", version)}
              />
            )}
            <div className="flex flex-col-reverse items-stretch justify-between gap-3 sm:flex-row sm:items-center">
              {step === 1 ? (
                <p className="text-center text-xs text-muted-foreground sm:text-left">
                  {onCreate
                    ? "Review the details before creating the account."
                    : "Already have an account?"}{" "}
                  {!onCreate && (
                    <Link href="/">
                      <Button variant="link" size="sm" className="text-xs">
                        Sign in
                      </Button>
                    </Link>
                  )}
                </p>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  className="text-sm"
                  size="lg"
                  onClick={() => changeStep(step - 1)}
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                  Back
                </Button>
              )}
              <Button
                variant="default"
                size="lg"
                className="text-sm"
                type="submit"
                disabled={
                  isSending || (step === 5 && !onCreate && !draft.terms_version)
                }
              >
                {isSending ? (
                  <>
                    <LoaderCircle className="animate-spin" aria-hidden="true" />
                    {onCreate ? "Creating account..." : "Sending code..."}
                  </>
                ) : step === 5 ? (
                  onCreate ? (
                    "Create account"
                  ) : (
                    "Confirm & Send Verification Code"
                  )
                ) : (
                  <>
                    Next
                    <ChevronRight className="size-4" aria-hidden="true" />
                  </>
                )}
              </Button>
            </div>
          </form>
        </ValidationContext.Provider>
      </CardContent>
    </Card>
  )
}
