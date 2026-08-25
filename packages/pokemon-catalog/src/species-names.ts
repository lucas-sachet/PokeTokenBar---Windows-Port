import type { CatalogBaseSpecies, CatalogEvolutionNode } from "./types.js"

export type { CatalogBaseSpecies }

function collectSpeciesNames(node: CatalogEvolutionNode, names: Map<number, string>): void {
  names.set(node.id, node.name)
  for (const child of node.evolvesTo) collectSpeciesNames(child, names)
}

export function speciesNameFromCatalog(
  catalog: CatalogBaseSpecies[],
  speciesId: number
): string | null {
  const names = new Map<number, string>()
  for (const species of catalog) collectSpeciesNames(species.evolutionTree, names)
  return names.get(speciesId) ?? null
}
