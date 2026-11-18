import { z } from "zod"

export const recordId = z.string().trim().min(1, "Invalid record ID.").max(128)
