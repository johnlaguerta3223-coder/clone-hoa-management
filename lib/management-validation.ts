import { z } from "zod"
import { profileSchema } from "@/lib/profile"
import { REPORT_STATUSES } from "@/lib/workspace"
import { emergencyContactSchema } from "@/lib/emergency-contact"

export const recordId = z
  .string()
  .min(1)
  .max(128)
  .regex(/^[A-Za-z0-9_-]+$/, "Invalid record ID.")
const text = (max: number) => z.string().trim().min(1).max(max)
export const catalogSchema = z
  .object({
    id: recordId.optional(),
    name: text(80),
    parent_id: z.union([recordId, z.literal("")]).default(""),
    active: z.boolean().default(true),
  })
  .strict()
export const personSchema = z
  .object({
    id: recordId.optional(),
    name: text(180),
    email: z.string().trim().email().max(254),
    password: z.string().min(8).max(128).optional(),
    active: z.boolean(),
    role: z.number().int().min(1).max(5),
    section_id: z.union([recordId, z.literal("")]).default(""),
    advisory_sections: z.array(recordId).max(100).default([]),
    emergency_contact: emergencyContactSchema.optional(),
    profile: profileSchema.optional(),
  })
  .strict()
export const reportSchema = z
  .object({
    victim_id: recordId,
    suspect_id: recordId,
    type: text(80),
    other_type: z.string().trim().max(180).default(""),
    occurred_at: text(30).refine(
      (value) =>
        Number.isFinite(Date.parse(value)) && Date.parse(value) <= Date.now(),
      "Choose a valid date in the past."
    ),
    location: text(200),
    description: z.string().trim().min(10).max(5000),
  })
  .strict()
export const reportUpdateSchema = z
  .object({
    id: recordId,
    status: z.enum(REPORT_STATUSES),
    offense_confirmed: z.boolean().default(false),
    disciplinary_action: z.string().trim().max(1000).default(""),
    resolution: z.string().trim().max(3000),
    suspect_id: z.union([recordId, z.literal("")]),
    victim_id: z.union([recordId, z.literal("")]),
  })
  .strict()
  .refine(
    (value) =>
      !["Resolved", "Dismissed"].includes(value.status) ||
      value.resolution.length >= 10,
    "Enter at least 10 characters explaining the case outcome."
  )
export const offensePolicySchema = z
  .object({ actions: z.array(z.string().trim().min(3).max(1000)).length(4) })
  .strict()
export const clearanceSchema = z
  .object({
    id: recordId,
    hold: z.boolean(),
    note: z.string().trim().min(3).max(1000),
  })
  .strict()
