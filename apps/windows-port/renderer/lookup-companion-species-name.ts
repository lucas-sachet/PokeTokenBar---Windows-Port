import catalog from "../../../packages/pokemon-catalog/data/catalog.json"
import { speciesNameFromCatalog, type CatalogBaseSpecies } from "@poketokenbar/pokemon-catalog/species-names"

export function lookupCompanionSpeciesName(speciesId: number): string | null {
  return speciesNameFromCatalog(catalog as CatalogBaseSpecies[], speciesId)
}
