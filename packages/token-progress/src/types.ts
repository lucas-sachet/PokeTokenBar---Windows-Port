export type Rarity = "common" | "uncommon" | "rare" | "legendary"

export interface UsageSnapshot {
  totalTokens: number
}

export interface CompanionGrowthInput {
  isEgg: boolean
  eggUsage: number
  usedAtStage: number
  rarity: Rarity
  totalForms: number
  stageIndex: number
}

/** Egg-only persisted meters. No species, Dex, or MonState. */
export interface CompanionGrowthState {
  usedSinceInstall: number
  eggUsage: number
}

export interface TokenProgress {
  totalTokens: number
  xp: number
  level: number
  currentLevelXp: number
  nextLevelXp: number
  progressPercent: number
  tokensToNext: number
}

export interface UsageObservation {
  providerId: string
  periodKey: string
  tokens: number
}

export interface ClaimedUsageLedger {
  installBaselineSet: boolean
  periodKey: string
  claimedTokensByProvider: Record<string, number>
}

export interface UsageDeltaResult {
  delta: number
  nextLedger: ClaimedUsageLedger
}
