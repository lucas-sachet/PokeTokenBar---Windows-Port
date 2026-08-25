import { applyGrowthUsage } from "./growth-machine.js"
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
 * Claimed-usage delta. Eggs incubate; an active companion grows via applyGrowthUsage.
 * Does not hatch.
 */
export function applyUsageDelta(
  growth: CompanionGrowthState,
  delta: number
): CompanionGrowthState {
  return applyGrowthUsage(growth, delta)
}

export function toCompanionGrowthInput(growth: CompanionGrowthState): CompanionGrowthInput {
  if (growth.active != null) {
    return {
      isEgg: false,
      eggUsage: nonNegativeFinite(growth.eggUsage),
      usedAtStage: nonNegativeFinite(growth.active.usedAtStage),
      rarity: growth.active.rarity,
      totalForms: growth.active.totalForms,
      stageIndex: growth.active.stageIndex,
    }
  }

  return {
    isEgg: true,
    eggUsage: nonNegativeFinite(growth.eggUsage),
    usedAtStage: 0,
    rarity: "common",
    totalForms: 3,
    stageIndex: 0,
  }
}