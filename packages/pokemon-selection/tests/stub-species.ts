import type { CatalogBaseSpecies } from "@poketokenbar/pokemon-catalog"

function stubSpecies(
  id: number,
  captureRate: number,
  name = `species-${id}`,
  flags?: { isLegendary?: boolean; isMythical?: boolean }
): CatalogBaseSpecies {
  return {
    id,
    name,
    captureRate,
    isLegendary: flags?.isLegendary ?? false,
    isMythical: flags?.isMythical ?? false,
    evolutionTree: { id, name, evolvesTo: [] },
  }
}

export { stubSpecies }
