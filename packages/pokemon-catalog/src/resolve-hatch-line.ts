import type { HatchLine } from "@poketokenbar/token-progress"
import { firstEvolutionPath, totalFormsForTree } from "./evolution.js"
import { loadCatalog } from "./load-catalog.js"
import { rarityFrom } from "./rarity.js"
import { speciesNameFromCatalog } from "./species-names.js"
import type { CatalogBaseSpecies } from "./types.js"

const catalogById = new Map<number, CatalogBaseSpecies>(
  loadCatalog().map((species) => [species.id, species])
)

export function listBaseSpecies(): CatalogBaseSpecies[] {
  return [...catalogById.values()]
}

export function getBaseSpecies(baseId: number): CatalogBaseSpecies | null {
  return catalogById.get(baseId) ?? null
}

export function getSpeciesName(speciesId: number): string | null {
  return speciesNameFromCatalog([...catalogById.values()], speciesId)
}

export function hatchLineFromSpecies(species: CatalogBaseSpecies): HatchLine {
  const pathIDs = firstEvolutionPath(species.evolutionTree)
  return {
    rarity: rarityFrom(species.captureRate, species.isLegendary, species.isMythical),
    totalForms: totalFormsForTree(species.evolutionTree),
    baseID: species.id,
    pathIDs,
    plannedPathIDs: [...pathIDs],
  }
}

/** Fail closed: unknown base keeps the caller on an egg (Swift line-fetch miss). */
export function resolveHatchLine(baseId: number): HatchLine | null {
  const species = getBaseSpecies(baseId)
  if (species === null) return null
  return hatchLineFromSpecies(species)
}