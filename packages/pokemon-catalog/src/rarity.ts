import type { Rarity } from "@poketokenbar/token-progress"

/** Swift `Rarity.captureRateCeiling` / `Rarity.from(captureRate:isLegendary:isMythical:)`. */
export const rareCaptureRateCeiling = 45
export const uncommonCaptureRateCeiling = 120
export const commonCaptureRateCeiling = 255

export function rarityFrom(
  captureRate: number,
  isLegendary: boolean,
  isMythical: boolean
): Rarity {
  if (isLegendary || isMythical) return "legendary"
  if (captureRate <= rareCaptureRateCeiling) return "rare"
  if (captureRate <= uncommonCaptureRateCeiling) return "uncommon"
  return "common"
}