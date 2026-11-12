import { z } from "zod"
import { getAdminDatabase } from "@/lib/firebase-admin"
import { getCurrentSession } from "@/lib/session"
const schema = z.object({ matrix: z.record(z.string(), z.record(z.string(), z.boolean())) })
export async function POST(request: Request) { const session = await getCurrentSession(); if (!session || session.role !== 1) return Response.json({ error: "Only root users can change permissions." }, { status: 403 }); try { const { matrix } = schema.parse(await request.json()); await getAdminDatabase().ref("access_permissions").set({ matrix, updated_at: Date.now(), updated_by: session.userId }); return Response.json({ success: true }) } catch { return Response.json({ error: "Invalid permission settings." }, { status: 400 }) } }
