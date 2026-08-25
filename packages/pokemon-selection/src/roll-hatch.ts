import { hatchLineFromSpecies } from "@poketokenbar/pokemon-catalog"
import type { CatalogBaseSpecies } from "@poketokenbar/pokemon-catalog"
import type { HatchLine } from "@poketokenbar/token-progress"

/** Swift `max(1, captureRate)` hatch weight (no collected-base half-weight yet). */
export function hatchSelectionWeight(captureRate: number): number {
  if (!Number.isFinite(captureRate)) return 1
  return Math.max(1, Math.trunc(captureRate))
}

function pickWeightedIndex(weights: readonly number[], draw: number): number | null {
  if (weights.length === 0) return null
  let totalWeight = 0
  for (const weight of weights) totalWeight += weight
  if (totalWeight <= 0) return null

  let remaining = draw
  if (!Number.isFinite(remaining)) remaining = 0
  remaining = Math.trunc(remaining)
  remaining %= totalWeight
  if (remaining < 0) remaining += totalWeight

  for (let candidateIndex = 0; candidateIndex < weights.length; candidateIndex += 1) {
    remaining -= weights[candidateIndex] ?? 0
    if (remaining < 0) return candidateIndex
  }
  return weights.length - 1
}

/**
 * One weighted pick from a base-species pool.
 * `randomIntegerExclusiveMax` is Swift `rng.next() % total` — inject a stub in tests.
 */
export function rollHatch(
  candidates: readonly CatalogBaseSpecies[],
  randomIntegerExclusiveMax: (exclusiveMax: number) => number
): HatchLine | null {
  if (candidates.length === 0) return null
  const weights = candidates.map((species) => hatchSelectionWeight(species.captureRate))
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0)
  const drawn = randomIntegerExclusiveMax(totalWeight)
  const pickedIndex = pickWeightedIndex(weights, drawn)
  if (pickedIndex === null) return null
  const species = candidates[pickedIndex]
  if (species === undefined) return null
  return hatchLineFromSpecies(species)
}
