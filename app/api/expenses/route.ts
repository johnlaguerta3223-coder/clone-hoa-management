import { randomUUID } from "node:crypto"
import { z } from "zod"
import { canAccessFromDatabase } from "@/lib/access-permissions-data"
import { currentBillingMonthLabel } from "@/lib/collector-status"
import { loadHoaExpenses } from "@/lib/expenses-data"
import { getAdminDatabase } from "@/lib/firebase-admin"
import { getCurrentSession } from "@/lib/session"

export const runtime = "nodejs"

const createExpenseSchema = z.object({
  category: z.string().trim().min(1, "Category is required.").max(120),
  description: z.string().trim().max(300).optional().default(""),
  amount: z.coerce.number().positive("Amount must be greater than 0."),
  month: z
    .string()
    .trim()
    .min(1)
    .max(60)
    .optional()
    .default(() => currentBillingMonthLabel()),
})

const updateExpenseSchema = z.object({
  id: z.string().trim().min(1),
  category: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(300).optional(),
  amount: z.coerce.number().positive().optional(),
  month: z.string().trim().min(1).max(60).optional(),
})

const deleteExpenseSchema = z.object({
  id: z.string().trim().min(1),
})

export async function GET() {
  const session = await getCurrentSession()
  if (!session) {
    return Response.json({ error: "Unauthorized." }, { status: 401 })
  }
  const expenses = await loadHoaExpenses()
  return Response.json({ expenses })
}

export async function POST(request: Request) {
  try {
    const session = await getCurrentSession()
    if (
      !session ||
      (session.role > 3 &&
        !(await canAccessFromDatabase(session.role, "expenses", "add")))
    ) {
      return Response.json(
        { error: "Only Root, Super Admin, or Admin can add expenses." },
        { status: 403 }
      )
    }

    const input = createExpenseSchema.parse(await request.json())
    const now = Date.now()
    const id = `exp_${now}_${randomUUID().slice(0, 6)}`
    const db = getAdminDatabase()
    await db.ref(`hoa_expenses/${id}`).set({
      id,
      category: input.category,
      description: input.description,
      amount: input.amount,
      month: input.month,
      recorded_by: session.name || session.email,
      is_deleted: 0,
      created_at: now,
      updated_at: now,
    })

    return Response.json({ success: true, id })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: error.issues[0]?.message || "Invalid expense data." },
        { status: 400 }
      )
    }
    console.error("Create expense failed", error)
    return Response.json({ error: "Unable to save expense." }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getCurrentSession()
    if (
      !session ||
      (session.role > 3 &&
        !(await canAccessFromDatabase(session.role, "expenses", "edit")))
    ) {
      return Response.json(
        { error: "Only Root, Super Admin, or Admin can update expenses." },
        { status: 403 }
      )
    }

    const input = updateExpenseSchema.parse(await request.json())
    const db = getAdminDatabase()
    const updates: Record<string, unknown> = {
      updated_at: Date.now(),
      recorded_by: session.name || session.email,
    }
    if (input.category !== undefined) updates.category = input.category
    if (input.description !== undefined) updates.description = input.description
    if (input.amount !== undefined) updates.amount = input.amount
    if (input.month !== undefined) updates.month = input.month

    await db.ref(`hoa_expenses/${input.id}`).update(updates)
    return Response.json({ success: true })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: error.issues[0]?.message || "Invalid expense update." },
        { status: 400 }
      )
    }
    console.error("Update expense failed", error)
    return Response.json(
      { error: "Unable to update expense." },
      { status: 500 }
    )
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getCurrentSession()
    if (
      !session ||
      (session.role > 3 &&
        !(await canAccessFromDatabase(session.role, "expenses", "delete")))
    ) {
      return Response.json(
        { error: "Only Root, Super Admin, or Admin can delete expenses." },
        { status: 403 }
      )
    }

    const { id } = deleteExpenseSchema.parse(await request.json())
    const db = getAdminDatabase()
    await db.ref(`hoa_expenses/${id}`).update({
      is_deleted: 1,
      updated_at: Date.now(),
    })
    return Response.json({ success: true })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: error.issues[0]?.message || "Invalid expense ID." },
        { status: 400 }
      )
    }
    console.error("Delete expense failed", error)
    return Response.json(
      { error: "Unable to delete expense." },
      { status: 500 }
    )
  }
}
