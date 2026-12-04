import {
  currentBillingMonthLabel,
  summarizeResidenceDues,
} from "@/lib/collector-status"
import type { ResidenceRecord } from "@/lib/workspace"

export type HouseholdStandingStatus =
  | "Good Standing (Q)"
  | "Late"
  | "Delinquent"
  | "Offset / Exempt"

export type HouseholdStandingEvaluation = {
  standing: HouseholdStandingStatus
  isQualified: boolean
  voting: boolean
  candidacy: boolean
  facilityUse: "Eligible" | "On Hold"
  overdueCount: number
  currentMonthPaid: boolean
  badgeVariant: "default" | "secondary" | "destructive"
}

/**
 * Evaluates a household's HOA standing based on UHVHAI rules (no monetary fine/interest):
 * - Offset / Exempt (e.g. Gate 2 & Gate 3 electricity): Qualified Good Standing
 * - Good Standing (Q): 0 overdue months
 * - Late: 1-2 overdue months (Voting: Yes, Candidacy: No, Facility: Eligible)
 * - Delinquent: 3+ overdue months (Voting: No, Candidacy: No, Facility: On Hold)
 */
export function evaluateHouseholdStanding(
  residence: Pick<ResidenceRecord, "payments" | "dues_exempt">,
  currentMonth = currentBillingMonthLabel()
): HouseholdStandingEvaluation {
  const dues = summarizeResidenceDues(residence.payments ?? [], currentMonth)

  if (residence.dues_exempt) {
    return {
      standing: "Offset / Exempt",
      isQualified: true,
      voting: true,
      candidacy: true,
      facilityUse: "Eligible",
      overdueCount: 0,
      currentMonthPaid: true,
      badgeVariant: "default",
    }
  }

  const overdueCount = dues.overdue_months.length
  if (overdueCount === 0) {
    return {
      standing: "Good Standing (Q)",
      isQualified: true,
      voting: true,
      candidacy: true,
      facilityUse: "Eligible",
      overdueCount: 0,
      currentMonthPaid: dues.current_month_paid,
      badgeVariant: "default",
    }
  }

  if (overdueCount <= 2) {
    return {
      standing: "Late",
      isQualified: false,
      voting: true,
      candidacy: false,
      facilityUse: "Eligible",
      overdueCount,
      currentMonthPaid: dues.current_month_paid,
      badgeVariant: "secondary",
    }
  }

  return {
    standing: "Delinquent",
    isQualified: false,
    voting: false,
    candidacy: false,
    facilityUse: "On Hold",
    overdueCount,
    currentMonthPaid: dues.current_month_paid,
    badgeVariant: "destructive",
  }
}
