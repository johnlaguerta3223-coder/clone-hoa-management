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
    description: "Monthly honorarium / payroll for 3 village security guards",
    amount: 45000,
  },
  {
    id: "seed_utility",
    category: "1 Utility Staff",
    description: "Monthly allowance for 1 village utility & maintenance staff",
    amount: 12000,
  },
  {
    id: "seed_streetlights",
    category: "Streetlights",
    description: "Meralco streetlights electricity & bulb replacements",
    amount: 14000,
  },
  {
    id: "seed_hoa_office",
    category: "HOA Office",
    description: "HOA office electricity, water, internet, and supplies",
    amount: 6500,
  },
  {
    id: "seed_gate1",
    category: "Gate 1 Operations",
    description: "Gate 1 guardhouse utilities & barrier maintenance",
    amount: 4500,
  },
  {
    id: "seed_court",
    category: "Covered Court",
    description: "Covered court lighting, cleaning, and upkeep",
    amount: 5000,
  },
  {
    id: "seed_repairs",
    category: "Repairs / Projects",
    description: "Drainage, road patching, and community repair fund",
    amount: 6000,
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
