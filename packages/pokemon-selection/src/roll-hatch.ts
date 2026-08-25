import { hatchLineFromSpecies, rarityFrom } from "@poketokenbar/pokemon-catalog"
import type { CatalogBaseSpecies } from "@poketokenbar/pokemon-catalog"
import type { HatchLine, Rarity } from "@poketokenbar/token-progress"
import { pokemonNatures } from "@poketokenbar/token-progress"
import {
  hatchEventKind,
  hatchRarityRollOrder,
  hatchRarityWeightsForEvent,
  type HatchEventKind,
} from "./rarity-economy.js"
import { pickNature, rollsShiny, shinyCharmDenominator, shinyDenominator } from "./hatch-identity.js"
import { pickWeightedIndex } from "./weighted-pick.js"

/** Swift `max(1, captureRate)` — used only inside a rarity bucket. */
export function hatchSelectionWeight(captureRate: number): number {
  if (!Number.isFinite(captureRate)) return 1
  return Math.max(1, Math.trunc(captureRate))
}

export interface RollHatchOptions {
  eventKind?: HatchEventKind
  charmOwned?: boolean
}

function speciesRarity(species: CatalogBaseSpecies): Rarity {
  return rarityFrom(species.captureRate, species.isLegendary, species.isMythical)
}

function candidatesForRarity(
  candidates: readonly CatalogBaseSpecies[],
  rarity: Rarity
): CatalogBaseSpecies[] {
  return candidates.filter((species) => speciesRarity(species) === rarity)
}

/**
 * Two rolls, both injected: rarity economy first, then capture_rate inside that bucket.
 * Empty rarity buckets are omitted so a missing tier does not keep the egg.
 */
export function rollHatch(
  candidates: readonly CatalogBaseSpecies[],
  randomIntegerExclusiveMax: (exclusiveMax: number) => number,
  options?: RollHatchOptions
): HatchLine | null {
  if (candidates.length === 0) return null

  const eventKind = options?.eventKind ?? hatchEventKind.standard
  const rarityWeights = hatchRarityWeightsForEvent(eventKind)
  const rarityBuckets = hatchRarityRollOrder
    .map((rarity) => ({
      rarity,
      species: candidatesForRarity(candidates, rarity),
      weight: rarityWeights[rarity],
    }))
    .filter((bucket) => bucket.species.length > 0 && bucket.weight > 0)

  if (rarityBuckets.length === 0) return null

  const rarityDraw = randomIntegerExclusiveMax(
    rarityBuckets.reduce((sum, bucket) => sum + bucket.weight, 0)
  )
  const rarityIndex = pickWeightedIndex(
    rarityBuckets.map((bucket) => bucket.weight),
    rarityDraw
  )
  if (rarityIndex === null) return null
  const pickedBucket = rarityBuckets[rarityIndex]
  if (pickedBucket === undefined) return null

  const speciesWeights = pickedBucket.species.map((species) =>
    hatchSelectionWeight(species.captureRate)
  )
  const speciesDraw = randomIntegerExclusiveMax(
    speciesWeights.reduce((sum, weight) => sum + weight, 0)
  )
  const speciesIndex = pickWeightedIndex(speciesWeights, speciesDraw)
  if (speciesIndex === null) return null
  const species = pickedBucket.species[speciesIndex]
  if (species === undefined) return null
  const hatchLine = hatchLineFromSpecies(species)
  const shinyExclusiveMax = options?.charmOwned ? shinyCharmDenominator : shinyDenominator
  const shinyRoll = randomIntegerExclusiveMax(shinyExclusiveMax)
  const natureRoll = randomIntegerExclusiveMax(pokemonNatures.length)
  return {
    ...hatchLine,
    shiny: rollsShiny(shinyRoll, options?.charmOwned ?? false),
    nature: pickNature(natureRoll),
  }
}
