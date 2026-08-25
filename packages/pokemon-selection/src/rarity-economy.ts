import type { Rarity } from "@poketokenbar/token-progress"

export const hatchEventKind = {
  standard: "standard",
} as const

export type HatchEventKind = (typeof hatchEventKind)[keyof typeof hatchEventKind]

/** Stable walk order for the rarity economy roll. */
export const hatchRarityRollOrder = ["common", "uncommon", "rare", "legendary"] as const

/**
 * Standard hatch economy (relative bars):
 * common 17, uncommon 9, rare 3, legendary 1.
 * Other event kinds can swap this table without touching XP.
 */
export const hatchRarityWeightsByEvent: Record<HatchEventKind, Record<Rarity, number>> = {
  standard: {
    common: 17,
    uncommon: 9,
    rare: 3,
    legendary: 1,
  },
}

export function hatchRarityWeightsForEvent(eventKind: HatchEventKind = hatchEventKind.standard): Record<Rarity, number> {
  return hatchRarityWeightsByEvent[eventKind]
}
