import type { CatalogEvolutionNode } from "./types.js"

/** Swift `EvoNode.depth`: 1 + max child depth (longest path, not node count). */
export function evolutionTreeDepth(node: CatalogEvolutionNode): number {
  if (node.evolvesTo.length === 0) return 1
  let longestChildDepth = 0
  for (const child of node.evolvesTo) {
    const childDepth = evolutionTreeDepth(child)
    if (childDepth > longestChildDepth) longestChildDepth = childDepth
  }
  return 1 + longestChildDepth
}

export function firstEvolutionPath(node: CatalogEvolutionNode): number[] {
  const speciesPath = [node.id]
  let current = node
  while (current.evolvesTo[0] !== undefined) {
    current = current.evolvesTo[0]
    speciesPath.push(current.id)
  }
  return speciesPath
}

export function totalFormsForTree(node: CatalogEvolutionNode): number {
  return Math.max(1, evolutionTreeDepth(node))
}