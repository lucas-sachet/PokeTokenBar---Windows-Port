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

export function totalFormsForTree(node: CatalogEvolutionNode): number {
  return Math.max(1, evolutionTreeDepth(node))
}