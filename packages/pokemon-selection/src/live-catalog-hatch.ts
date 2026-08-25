import { listBaseSpecies } from "@poketokenbar/pokemon-catalog"
import type { HatchLine } from "@poketokenbar/token-progress"
import { cryptographicHatchInteger } from "./cryptographic-hatch-integer.js"
import { rollHatch, type RollHatchOptions } from "./roll-hatch.js"

export function rollLiveCatalogHatch(options?: RollHatchOptions): HatchLine | null {
  return rollHatch(listBaseSpecies(), cryptographicHatchInteger, options)
}
