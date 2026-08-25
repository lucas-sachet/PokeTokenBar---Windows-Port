import type { PokemonNature } from "./natures.js"

export type { PokemonNature } from "./natures.js"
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

export interface MonState {
  rarity: Rarity
  totalForms: number
  stageIndex: number
  usedAtStage: number
  baseID?: number
  pathIDs?: number[]
  plannedPathIDs?: number[]
  shiny?: boolean
  nature?: PokemonNature
}

export interface HatchLine {
  rarity: Rarity
  totalForms: number
  baseID?: number
  pathIDs?: number[]
  plannedPathIDs?: number[]
  shiny?: boolean
  nature?: PokemonNature
}

/**
 * Growth meters. Omitted or null `active` is an egg (`active == nil` in Swift).
 */
export interface CompanionGrowthState {
  usedSinceInstall: number
  eggUsage: number
  active?: MonState | null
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
