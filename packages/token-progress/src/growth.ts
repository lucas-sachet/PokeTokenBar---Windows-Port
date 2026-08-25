import { graduationTotals } from "./constants.js"
import type { Rarity } from "./types.js"

/**
 * Swift `Double.rounded()` default is `.toNearestOrEven`, then `Int(...)`.
 */
export function swiftRoundedToInt(value: number): number {
  if (!Number.isFinite(value)) throw new Error("phaseThreshold input is not finite")
  const floor = Math.floor(value)
  const fraction = value - floor
  if (fraction < 0.5) return floor
  if (fraction > 0.5) return floor + 1
  return floor % 2 === 0 ? floor : floor + 1
}

export function graduationTotal(rarity: Rarity): number {
  return graduationTotals[rarity]
}

/** Swift `PokemonBalance.phaseThreshold(rarity:totalForms:stageIndex:)` */
export function phaseThreshold(rarity: Rarity, totalForms: number, stageIndex: number): number {
  const formCount = Math.max(1, totalForms)
  const oneBasedStage = stageIndex + 1
  const total = graduationTotal(rarity)
  const denominator = (formCount * (formCount + 1)) / 2
  return swiftRoundedToInt((total * oneBasedStage) / denominator)
}
