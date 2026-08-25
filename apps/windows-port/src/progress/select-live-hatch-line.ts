import { rollLiveCatalogHatch } from "@poketokenbar/pokemon-selection"
import type { HatchLine } from "@poketokenbar/token-progress"

export function selectLiveHatchLine(): HatchLine | null {
  return rollLiveCatalogHatch()
}
