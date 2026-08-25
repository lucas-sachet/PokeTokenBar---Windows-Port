export interface CatalogEvolutionNode {
  id: number
  name: string
  evolvesTo: CatalogEvolutionNode[]
}

export interface CatalogBaseSpecies {
  id: number
  name: string
  captureRate: number
  isLegendary: boolean
  isMythical: boolean
  evolutionTree: CatalogEvolutionNode
}