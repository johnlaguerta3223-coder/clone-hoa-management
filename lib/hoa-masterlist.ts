export const OFFICIAL_STREETS = [
  "Acacia Street",
  "Almaciga Street",
  "Apitong Street",
  "Banaba Street",
  "Dao Street",
  "Guijo Street",
  "Ipil Street",
  "Kamagong Street",
  "Lauan Street",
  "Mahogany Street",
  "Mayapis Street",
  "Molave Street",
  "Narra Street",
  "Palo Maria Street",
  "Red Lauan Street",
  "Talisay Street",
  "Tanguile Street",
  "Tindalo Street",
  "White Lauan Street",
  "Yakal Street",
  "Hillcrest Main Road",
  "Congress Road",
] as const

export const OFFICIAL_BLOCKS = Array.from({ length: 23 }, (_, i) =>
  String(i + 1)
)

export const PROPERTY_TYPES = [
  "Residential",
  "Apartment",
  "Commercial",
  "Church",
] as const

export type PropertyType = (typeof PROPERTY_TYPES)[number]

export const PAYMENT_CHANNELS = [
  "Collector Terminal (Cash)",
  "Office Walk-in (Cash)",
  "Bank Deposit (Verification)",
] as const

export type PaymentChannel = (typeof PAYMENT_CHANNELS)[number]

export const PAYER_TYPES = ["Owner", "Tenant", "Representative"] as const

export type PayerType = (typeof PAYER_TYPES)[number]

export const HOA_MONTHLY_DUES_RATE = 150
export const HOA_TARGET_HOUSEHOLDS = 1241
export const HOA_TARGET_MONTHLY_COLLECTION =
  HOA_TARGET_HOUSEHOLDS * HOA_MONTHLY_DUES_RATE

export const EXPENSE_CATEGORIES = [
  "3 Guards (Security)",
  "1 Utility Staff",
  "Streetlights",
  "HOA Office",
  "Gate 1 Operations",
  "Covered Court",
  "Repairs / Projects",
  "Other",
] as const

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number]
