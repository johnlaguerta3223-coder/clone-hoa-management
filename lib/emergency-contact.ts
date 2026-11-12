import { z } from "zod"

export const optionalParentEmail = z
  .union([z.literal(""), z.string().trim().email().max(254)])
  .optional()
  .default("")
export const emergencyContactSchema = z
  .object({
    mother_name: z.string().trim().max(100).default(""),
    mother_phone_number: z.string().trim().max(25).default(""),
    mother_email: optionalParentEmail,
    father_name: z.string().trim().max(100).default(""),
    father_phone_number: z.string().trim().max(25).default(""),
    father_email: optionalParentEmail,
  })
  .strict()
export type EmergencyContact = z.infer<typeof emergencyContactSchema>
export const emergencyFields = [
  { key: "mother_name", label: "Mother's name", type: "text", max: 100 },
  {
    key: "mother_phone_number",
    label: "Mother's phone number",
    type: "tel",
    max: 25,
  },
  {
    key: "mother_email",
    label: "Mother's email (optional)",
    type: "email",
    max: 254,
  },
  { key: "father_name", label: "Father's name", type: "text", max: 100 },
  {
    key: "father_phone_number",
    label: "Father's phone number",
    type: "tel",
    max: 25,
  },
  {
    key: "father_email",
    label: "Father's email (optional)",
    type: "email",
    max: 254,
  },
] as const
