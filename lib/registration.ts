import { z } from "zod"
import { format, subYears } from "date-fns"
import { optionalParentEmail } from "@/lib/emergency-contact"

const optionalName = z.string().trim().max(40)
const requiredText = (label: string, maximum = 100) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .max(maximum, `${label} is too long.`)

export const gradesBySchoolLevel: Record<string, readonly string[]> = {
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

export const sendVerificationCodeSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(254),
  verification_id: z.string().uuid().optional(),
})

export const registrationSchema = z.object({
  verification_id: z.string().uuid(),
  code: z.string().regex(/^\d{6}$/, "Enter the 6-digit verification code."),
  email: z.string().trim().email("Enter a valid email address.").max(254),
  password: z
    .string()
    .min(8, "Password must contain at least 8 characters.")
    .max(128),
  school_id_number: z
    .string()
    .trim()
    .min(3, "School ID Number is required.")
    .max(50)
    .regex(
      /^[A-Za-z0-9][A-Za-z0-9 _-]*$/,
      "School ID Number contains unsupported characters."
    ),
  prefix: optionalName,
  mother_name: requiredText("Mother's name"),
  mother_email: z
    .string()
    .trim()
    .min(1, "Mother's email is required.")
    .email("Enter a valid email address for your mother.")
    .max(254),
  mother_phone_number: requiredText("Mother's phone number", 25).regex(
    /^[+\d][\d ()-]{6,24}$/,
    "Enter a valid phone number for your mother."
  ),
  mother_occupation: z.string().trim().max(100).optional().default(""),
  father_name: z.string().trim().max(100).optional().default(""),
  father_email: optionalParentEmail,
  father_phone_number: z
    .string()
    .trim()
    .max(25)
    .refine(
      (value) => value === "" || /^[+\d][\d ()-]{6,24}$/.test(value),
      "Enter a valid phone number for your father."
    )
    .optional()
    .default(""),
  father_occupation: z.string().trim().max(100).optional().default(""),
  first_name: requiredText("First name", 60),
  middle_name: optionalName,
  last_name: requiredText("Last name", 60),
  suffix_name: optionalName,
  gender: requiredText("Gender", 40),
  religion: requiredText("Religion", 80),
  mobile_number: z
    .string()
    .trim()
    .regex(/^\+639\d{9}$/, "Enter a valid Philippine mobile number."),
  birthday: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid birthday.")
    .refine((value) => {
      const date = new Date(`${value}T00:00:00Z`)
      return (
        !Number.isNaN(date.valueOf()) &&
        date.toISOString().slice(0, 10) === value &&
        date <= new Date()
      )
    }, "Enter a valid birthday.")
    .refine(
      (value) => value <= format(subYears(new Date(), 6), "yyyy-MM-dd"),
      "You must be at least 6 years old to register."
    ),
  region: requiredText("Region"),
  province: requiredText("Province"),
  city: requiredText("City/Municipality"),
  barangay: requiredText("Barangay"),
  street: requiredText("Street", 150),
  school_level: requiredText("School level", 80),
  grade: requiredText("Grade", 80),
  section: requiredText("Section", 80),
})

export type RegistrationRequest = z.infer<typeof registrationSchema>

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase()
}

export function normalizeSchoolId(schoolId: string) {
  return schoolId.trim().toUpperCase().replace(/\s+/g, "")
}
