import { z } from "zod"
import {
  emergencyFields,
  emergencyContactSchema,
} from "@/lib/emergency-contact"

export const profileFields = [
  { key: "prefix", label: "Prefix", max: 60 },
  { key: "first_name", label: "First name", max: 60, required: true },
  { key: "middle_name", label: "Middle name", max: 60 },
  { key: "last_name", label: "Last name", max: 60, required: true },
  { key: "suffix_name", label: "Suffix", max: 60 },
  { key: "gender", label: "Gender", max: 40 },
  { key: "religion", label: "Religion", max: 80 },
  { key: "birthday", label: "Birthday", max: 10, type: "date" },
  { key: "mobile_number", label: "Mobile number", max: 13, type: "tel" },
  { key: "region", label: "Region", max: 120 },
  { key: "province", label: "Province", max: 120 },
  { key: "city", label: "City / municipality", max: 120 },
  { key: "barangay", label: "Barangay", max: 120 },
  { key: "street", label: "Street", max: 150 },
  ...emergencyFields,
] as const

const optionalText = (max: number) => z.string().trim().max(max)
export const profileSchema = z
  .object({
    prefix: optionalText(60),
    first_name: z.string().trim().min(1).max(60),
    middle_name: optionalText(60),
    last_name: z.string().trim().min(1).max(60),
    suffix_name: optionalText(60),
    gender: optionalText(40),
    religion: optionalText(80),
    birthday: z.string().refine((value) => {
      if (!value) return true
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
      const date = new Date(`${value}T00:00:00Z`)
      return (
        Number.isFinite(date.valueOf()) &&
        date.toISOString().slice(0, 10) === value &&
        date <= new Date()
      )
    }, "Enter a valid birthday in the past."),
    mobile_number: z.union([
      z.literal(""),
      z.string().regex(/^\+639\d{9}$/, "Use the format +639XXXXXXXXX."),
    ]),
    region: optionalText(120),
    province: optionalText(120),
    city: optionalText(120),
    barangay: optionalText(120),
    street: optionalText(150),
    ...emergencyContactSchema.shape,
  })
  .strict()

export type ProfileInput = z.infer<typeof profileSchema>
export const profileUpdateSchema = profileSchema.extend({
  school: z
    .object({
      school_level: z.string().trim().min(1).max(120),
      grade: z.string().trim().min(1).max(120),
      section: z.string().trim().min(1).max(120),
    })
    .strict()
    .optional(),
})
export type ProfileDetails = ProfileInput & {
  username?: string
  full_name: string
  full_address: string
  employee_number?: string
  school_id_number: string
  school_level: string
  grade: string
  section: string
  advisory_sections: string[]
}
