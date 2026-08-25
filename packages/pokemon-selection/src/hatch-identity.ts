import { pokemonNatures, type PokemonNature } from "@poketokenbar/token-progress"

/** Swift `PokemonOdds.shinyDenominator` */
export const shinyDenominator = 64
/** Swift `ShinyCharm.shinyDenominator` */
export const shinyCharmDenominator = 48

export function rollsShiny(roll: number, charmOwned = false): boolean {
  const denominator = charmOwned ? shinyCharmDenominator : shinyDenominator
  if (!Number.isFinite(roll) || denominator <= 0) return false
  return Math.trunc(roll) % denominator === 0
}

export function pickNature(draw: number): PokemonNature {
  const natureCount = pokemonNatures.length
  let natureIndex = Math.trunc(draw)
  if (!Number.isFinite(natureIndex)) natureIndex = 0
  natureIndex %= natureCount
  if (natureIndex < 0) natureIndex += natureCount
  return pokemonNatures[natureIndex] ?? "hardy"
}
