import type { CompanionGrowthInput, CompanionGrowthState } from "./types.js"

export function emptyCompanionGrowthState(): CompanionGrowthState {
  return {
    usedSinceInstall: 0,
    eggUsage: 0,
  }
}

function nonNegativeFinite(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0
  return value
}

/**
 * Apply a claimed-usage delta while the companion is an egg (`active == nil`).
 * Does not hatch, evolve, or write usedAtStage.
 */
export function applyUsageDelta(
  growth: CompanionGrowthState,
  delta: number
): CompanionGrowthState {
  const increment = Number.isFinite(delta) && delta > 0 ? delta : 0
  return {
    usedSinceInstall: nonNegativeFinite(growth.usedSinceInstall) + increment,
    eggUsage: nonNegativeFinite(growth.eggUsage) + increment,
  }
}

/** Map persisted egg meters to TokenProgress input. Pokémon fields are unused placeholders. */
export function toCompanionGrowthInput(growth: CompanionGrowthState): CompanionGrowthInput {
  return {
    isEgg: true,
    eggUsage: nonNegativeFinite(growth.eggUsage),
    usedAtStage: 0,
    rarity: "common",
    totalForms: 3,
    stageIndex: 0,
  }
}