import type { CatalogBaseSpecies } from "@poketokenbar/pokemon-catalog"

function stubSpecies(id: number, captureRate: number, name = `species-${id}`): CatalogBaseSpecies {
  return {
    id,
    name,
    captureRate,
    isLegendary: false,
    isMythical: false,
    evolutionTree: { id, name, evolvesTo: [] },
  }
}

export { stubSpecies }
