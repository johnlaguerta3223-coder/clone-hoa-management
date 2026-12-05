import "server-only"
import { currentBillingMonthLabel } from "@/lib/collector-status"
import { getAdminDatabase } from "@/lib/firebase-admin"

export type HoaExpenseRecord = {
  id: string
  category: string
  description: string
  amount: number
  month: string
  recorded_by: string
  created_at: number
  updated_at: number
}

const DEFAULT_MONTHLY_EXPENSES: Array<{
  id: string
  category: string
  description: string
  amount: number
}> = [
  {
    id: "seed_guards",
    category: "3 Guards (Security)",
    description: "Monthly payroll for 3 village security guards (₱10,000 each)",
    amount: 30000,
  },
  {
    id: "seed_utility",
    category: "1 Utility Staff",
    description: "Monthly allowance for 1 village utility & maintenance staff",
    amount: 10000,
  },
  {
    id: "seed_streetlights",
    category: "Streetlights",
    description: "Meralco village streetlights electricity",
    amount: 40000,
  },
  {
    id: "seed_hoa_office",
    category: "HOA Office",
    description: "HOA office electricity and water utilities",
    amount: 5000,
  },
  {
    id: "seed_gates",
    category: "Gates 1–3 Electricity",
    description: "Combined electricity for Gates 1, 2, and 3",
    amount: 4000,
  },
  {
    id: "seed_court",
    category: "Covered Court",
    description: "Covered court electricity and lighting",
    amount: 5000,
  },
]

export async function loadHoaExpenses(): Promise<HoaExpenseRecord[]> {
  const currentMonth = currentBillingMonthLabel()
  try {
    const db = getAdminDatabase()
    const snap = await db.ref("hoa_expenses").get()
    const raw = snap.val() as Record<string, Record<string, unknown>> | null

    if (!raw || typeof raw !== "object" || Object.keys(raw).length === 0) {
      const now = Date.now()
      const seeded: Record<string, HoaExpenseRecord> = {}
      for (const item of DEFAULT_MONTHLY_EXPENSES) {
        seeded[item.id] = {
          id: item.id,
          category: item.category,
          description: item.description,
          amount: item.amount,
          month: currentMonth,
          recorded_by: "System",
          created_at: now,
          updated_at: now,
        }
      }
      await db.ref("hoa_expenses").set(seeded)
      return Object.values(seeded)
    }

    return Object.entries(raw)
      .flatMap(([id, val]) => {
        if (!val || typeof val !== "object") return []
        if (val.is_deleted === 1 || val.is_deleted === true) return []
        return [
          {
            id,
            category: String(val.category ?? "Other").trim() || "Other",
            description: String(val.description ?? "").trim(),
            amount: Number(val.amount ?? 0) || 0,
            month: String(val.month ?? currentMonth).trim() || currentMonth,
            recorded_by: String(val.recorded_by ?? "Admin").trim() || "Admin",
            created_at: Number(val.created_at ?? 0) || 0,
            updated_at: Number(val.updated_at ?? 0) || 0,
          },
        ]
      })
      .sort((a, b) => b.created_at - a.created_at)
  } catch (error) {
    console.error("Unable to load HOA expenses", error)
    const now = Date.now()
    return DEFAULT_MONTHLY_EXPENSES.map((item) => ({
      ...item,
      month: currentMonth,
      recorded_by: "System",
      created_at: now,
      updated_at: now,
    }))
  }
}
