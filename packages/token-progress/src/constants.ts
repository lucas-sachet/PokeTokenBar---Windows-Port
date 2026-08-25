import type { Rarity } from "./types.js"

/** Swift `PokemonBalance.eggHatchThreshold` */
export const eggHatchThreshold = 5_000_000

/** Swift `PokemonBalance.graduationTotal` */
export const graduationTotals: Record<Rarity, number> = {
  common: 750_000_000,
  uncommon: 1_875_000_000,
  rare: 3_000_000_000,
  legendary: 6_000_000_000,
}
