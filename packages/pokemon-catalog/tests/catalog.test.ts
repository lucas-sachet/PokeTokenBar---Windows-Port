import assert from "node:assert/strict"
import { test } from "node:test"
import { evolutionTreeDepth, firstEvolutionPath, totalFormsForTree } from "../src/evolution.js"
import { getBaseSpecies, getSpeciesName, listBaseSpecies, loadCatalog } from "../src/index.js"
import type { CatalogEvolutionNode } from "../src/types.js"

test("catalog loads unique bases in the Gen-V sprite range", () => {
  const bases = loadCatalog()
  const ids = bases.map((species) => species.id)
  assert.equal(ids.length, new Set(ids).size)
  for (const id of ids) {
    assert.ok(id >= 1 && id <= 649)
  }
  assert.deepEqual(
    listBaseSpecies().map((species) => species.id).sort((a, b) => a - b),
    [...ids].sort((a, b) => a - b)
  )
})

test("bulbasaur is a linear 3-form line", () => {
  const bulbasaur = getBaseSpecies(1)
  assert.equal(bulbasaur?.name, "bulbasaur")
  assert.equal(totalFormsForTree(bulbasaur!.evolutionTree), 3)
  assert.equal(evolutionTreeDepth(bulbasaur!.evolutionTree), 3)
})

test("unown is a 1-form line", () => {
  const unown = getBaseSpecies(201)
  assert.equal(totalFormsForTree(unown!.evolutionTree), 1)
})

test("wurmple branch depth is the longest path not the node count", () => {
  const wurmple = getBaseSpecies(265)
  assert.equal(evolutionTreeDepth(wurmple!.evolutionTree), 3)
  const nodeCount = countNodes(wurmple!.evolutionTree)
  assert.equal(nodeCount, 5)
  assert.ok(nodeCount > evolutionTreeDepth(wurmple!.evolutionTree))
})

test("eevee branch depth is two not the number of evolutions", () => {
  const eevee = getBaseSpecies(133)
  assert.equal(evolutionTreeDepth(eevee!.evolutionTree), 2)
  assert.equal(eevee!.evolutionTree.evolvesTo.length, 7)
})

test("hatch pool is Gen-V bases without Ditto", () => {
  const bases = listBaseSpecies()
  assert.ok(bases.length >= 150)
  assert.equal(bases.some((species) => species.id === 132), false)
  assert.ok(getBaseSpecies(172))
  assert.equal(getBaseSpecies(25), null)
  assert.equal(getSpeciesName(25), "pikachu")
})

test("first evolution path is linear for bulbasaur and the first branch for wurmple", () => {
  const bulbasaur = getBaseSpecies(1)
  const wurmple = getBaseSpecies(265)
  assert.deepEqual(firstEvolutionPath(bulbasaur!.evolutionTree), [1, 2, 3])
  assert.deepEqual(firstEvolutionPath(wurmple!.evolutionTree), [265, 266, 267])
})

function countNodes(node: CatalogEvolutionNode): number {
  return 1 + node.evolvesTo.reduce((sum, child) => sum + countNodes(child), 0)
}