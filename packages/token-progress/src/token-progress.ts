import { eggHatchThreshold } from "./constants.js"
import { phaseThreshold } from "./growth.js"
import type { CompanionGrowthInput, TokenProgress, UsageSnapshot } from "./types.js"

function clampPercent(value: number): number {
  if (value < 0) return 0
  if (value > 100) return 100
  return value
}

function phaseProgress(currentXp: number, nextLevelXp: number): Pick<
  TokenProgress,
  "xp" | "currentLevelXp" | "nextLevelXp" | "progressPercent" | "tokensToNext"
> {
  const safeCurrent = Math.max(0, currentXp)
  const safeNext = Math.max(0, nextLevelXp)
  const tokensToNext = Math.max(0, safeNext - safeCurrent)
  const progressPercent = safeNext === 0 ? 0 : clampPercent((safeCurrent / safeNext) * 100)
  return {
    xp: safeCurrent,
    currentLevelXp: safeCurrent,
    nextLevelXp: safeNext,
    progressPercent,
    tokensToNext,
  }
}

export function calculateTokenProgress(
  snapshot: UsageSnapshot,
  growth: CompanionGrowthInput
): TokenProgress {
  if (growth.isEgg) {
    return {
      totalTokens: snapshot.totalTokens,
      level: 0,
      ...phaseProgress(growth.eggUsage, eggHatchThreshold),
    }
  }

  return {
    totalTokens: snapshot.totalTokens,
    level: growth.stageIndex + 1,
    ...phaseProgress(
      growth.usedAtStage,
      phaseThreshold(growth.rarity, growth.totalForms, growth.stageIndex)
    ),
  }
}
