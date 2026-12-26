import { OFFICIAL_STREETS } from "@/lib/hoa-masterlist"
import type { ResidenceRecord } from "@/lib/workspace"

export type HouseholdCandidate = {
  id?: string
  registration_no?: string
  first_name?: string
  middle_name?: string
  last_name?: string
  name?: string
  street?: string
  blk?: string
  lot?: string
  house_number?: string
  ownership?: string
}

export type DuplicateMatch = {
  id: string
  registration_no: string
  name: string
  address: string
  confidence: number
  severity: "exact" | "high" | "possible"
  reasons: string[]
}

export type DuplicatePair = {
  a: { id: string; registration_no: string; name: string; address: string }
  b: { id: string; registration_no: string; name: string; address: string }
  confidence: number
  severity: "exact" | "high" | "possible"
  reasons: string[]
}

export type IncompleteIssue = {
  id: string
  registration_no: string
  name: string
  address: string
  issues: string[]
}

export type HouseholdDataQualityReport = {
  totalRecords: number
  cleanRecords: number
  qualityScore: number
  duplicatePairs: DuplicatePair[]
  incompleteRecords: IncompleteIssue[]
}

function normalizeText(value?: string): string {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function normalizeToken(value?: string): string {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .trim()
}

export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length

  const prev = new Array<number>(b.length + 1)
  const curr = new Array<number>(b.length + 1)
  for (let j = 0; j <= b.length; j++) prev[j] = j

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost)
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j]
  }
  return prev[b.length]
}

export function stringSimilarity(a: string, b: string): number {
  const na = normalizeText(a)
  const nb = normalizeText(b)
  if (!na || !nb) return 0
  if (na === nb) return 100
  const maxLen = Math.max(na.length, nb.length)
  if (maxLen === 0) return 0
  const dist = levenshteinDistance(na, nb)
  return Math.max(0, Math.round(((maxLen - dist) / maxLen) * 100))
}

function buildCanonicalName(item: HouseholdCandidate): string {
  const structured = [item.first_name, item.last_name]
    .map((s) => String(s ?? "").trim())
    .filter(Boolean)
    .join(" ")
  return structured || String(item.name ?? "").trim()
}

function buildReversedName(item: HouseholdCandidate): string {
  const structured = [item.last_name, item.first_name]
    .map((s) => String(s ?? "").trim())
    .filter(Boolean)
    .join(" ")
  return structured || buildCanonicalName(item)
}

export function formatHouseholdAddress(item: HouseholdCandidate): string {
  return (
    [
      item.house_number ? `#${item.house_number}` : "",
      item.blk ? `Blk ${item.blk}` : "",
      item.lot ? `Lot ${item.lot}` : "",
      item.street ? `${item.street} St.` : "",
    ]
      .filter(Boolean)
      .join(", ") || "Incomplete address"
  )
}

function computePairSimilarity(
  a: HouseholdCandidate,
  b: HouseholdCandidate
): {
  confidence: number
  severity: "exact" | "high" | "possible"
  reasons: string[]
} | null {
  const reasons: string[] = []
  let score = 0

  const regA = normalizeToken(a.registration_no)
  const regB = normalizeToken(b.registration_no)
  if (regA && regB && regA === regB) {
    reasons.push("Exact DHSUD-NCR Registration No. match")
    return { confidence: 100, severity: "exact", reasons }
  }

  const streetA = normalizeText(a.street)
  const streetB = normalizeText(b.street)
  const blkA = normalizeToken(a.blk)
  const blkB = normalizeToken(b.blk)
  const lotA = normalizeToken(a.lot)
  const lotB = normalizeToken(b.lot)
  const houseA = normalizeToken(a.house_number)
  const houseB = normalizeToken(b.house_number)

  const sameStreet = Boolean(streetA && streetB && streetA === streetB)
  const sameBlkLot = Boolean(
    sameStreet && blkA && blkB && lotA && lotB && blkA === blkB && lotA === lotB
  )
  const sameHouse = Boolean(
    sameStreet && houseA && houseB && houseA === houseB
  )

  const nameA = buildCanonicalName(a)
  const nameB = buildCanonicalName(b)
  const nameSimDirect = stringSimilarity(nameA, nameB)
  const nameSimReversed = stringSimilarity(nameA, buildReversedName(b))
  const nameSim = Math.max(nameSimDirect, nameSimReversed)

  if (sameBlkLot) {
    reasons.push(
      `Same Street & Block/Lot (${a.street} St., Blk ${a.blk} Lot ${a.lot})`
    )
    score += 65
  } else if (sameHouse) {
    reasons.push(`Same Street & House No. (${a.street} St., #${a.house_number})`)
    score += 60
  }

  if (nameSim >= 82) {
    reasons.push(
      nameSim === 100
        ? `Exact homeowner name match (${nameB})`
        : `${nameSim}% similar homeowner name (${nameB})`
    )
    score += nameSim >= 92 ? 45 : 35
  }

  if (reasons.length === 0) return null

  const confidence = Math.min(99, score)
  if (sameBlkLot && nameSim >= 82) {
    return { confidence: Math.max(95, confidence), severity: "exact", reasons }
  }
  if (sameBlkLot || (sameHouse && nameSim >= 82) || nameSim === 100) {
    return { confidence: Math.max(85, confidence), severity: "high", reasons }
  }
  if (confidence >= 60 || nameSim >= 88) {
    return {
      confidence: Math.max(70, confidence, nameSim),
      severity: "possible",
      reasons,
    }
  }
  return null
}

export function findDuplicateMatches(
  candidate: HouseholdCandidate,
  existingRecords: HouseholdCandidate[],
  ignoreId?: string
): DuplicateMatch[] {
  const matches: DuplicateMatch[] = []

  for (const existing of existingRecords) {
    if (ignoreId && existing.id === ignoreId) continue
    const result = computePairSimilarity(candidate, existing)
    if (!result) continue

    matches.push({
      id: existing.id || existing.registration_no || "",
      registration_no: existing.registration_no || "",
      name: buildCanonicalName(existing) || existing.name || "Unnamed",
      address: formatHouseholdAddress(existing),
      confidence: result.confidence,
      severity: result.severity,
      reasons: result.reasons,
    })
  }

  return matches.sort((x, y) => y.confidence - x.confidence).slice(0, 5)
}

export function scanHouseholdDataQuality(
  residences: ResidenceRecord[]
): HouseholdDataQualityReport {
  const active = residences.filter((r) => r.is_deleted === 0)
  const officialSet = new Set(
    OFFICIAL_STREETS.map((s) => normalizeText(s))
  )

  const incompleteRecords: IncompleteIssue[] = []
  const duplicatePairs: DuplicatePair[] = []

  for (const r of active) {
    const issues: string[] = []
    if (!r.first_name?.trim() || !r.last_name?.trim()) {
      issues.push("Missing standardized First or Last Name")
    }
    if (!r.street?.trim()) {
      issues.push("Missing Street")
    } else if (!officialSet.has(normalizeText(r.street))) {
      issues.push(`Non-standard street spelling ("${r.street}")`)
    }
    const hasBlkLot = Boolean(r.blk?.trim() && r.lot?.trim())
    const hasHouse = Boolean(r.house_number?.trim())
    if (!hasBlkLot && !hasHouse) {
      issues.push("Missing Block/Lot or House Number")
    } else if ((r.blk?.trim() && !r.lot?.trim()) || (!r.blk?.trim() && r.lot?.trim())) {
      issues.push("Incomplete Block/Lot pair")
    }
    if (!r.ownership) {
      issues.push("Missing Household Type (Owner/Tenant)")
    }

    if (issues.length > 0) {
      incompleteRecords.push({
        id: r.id,
        registration_no: r.registration_no,
        name: r.name,
        address: formatHouseholdAddress(r),
        issues,
      })
    }
  }

  for (let i = 0; i < active.length; i++) {
    for (let j = i + 1; j < active.length; j++) {
      const result = computePairSimilarity(active[i], active[j])
      if (!result) continue
      duplicatePairs.push({
        a: {
          id: active[i].id,
          registration_no: active[i].registration_no,
          name: active[i].name,
          address: formatHouseholdAddress(active[i]),
        },
        b: {
          id: active[j].id,
          registration_no: active[j].registration_no,
          name: active[j].name,
          address: formatHouseholdAddress(active[j]),
        },
        confidence: result.confidence,
        severity: result.severity,
        reasons: result.reasons,
      })
    }
  }

  duplicatePairs.sort((x, y) => y.confidence - x.confidence)

  const flaggedIds = new Set<string>()
  for (const inc of incompleteRecords) flaggedIds.add(inc.id)
  for (const dup of duplicatePairs) {
    flaggedIds.add(dup.a.id)
    flaggedIds.add(dup.b.id)
  }

  const totalRecords = active.length
  const cleanRecords = Math.max(0, totalRecords - flaggedIds.size)
  const qualityScore =
    totalRecords > 0 ? Math.round((cleanRecords / totalRecords) * 100) : 100

  return {
    totalRecords,
    cleanRecords,
    qualityScore,
    duplicatePairs,
    incompleteRecords,
  }
}
