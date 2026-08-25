import assert from "node:assert/strict"
import { test } from "node:test"
import { hatchLineFromSpecies, listBaseSpecies } from "@poketokenbar/pokemon-catalog"
import { hatchSelectionWeight, rollHatch } from "../src/index.js"
import { stubSpecies } from "./stub-species.js"

test("empty candidate pool keeps the egg", () => {
  assert.equal(rollHatch([], () => 0), null)
})

test("a single candidate always hatches that species", () => {
  const unown = stubSpecies(201, 225, "unown")
  const line = rollHatch([unown], () => 99)
  assert.deepEqual(line, hatchLineFromSpecies(unown))
})

test("capture_rate is the hatch weight like Swift", () => {
  assert.equal(hatchSelectionWeight(255), 255)
  assert.equal(hatchSelectionWeight(3), 3)
  assert.equal(hatchSelectionWeight(0), 1)
  assert.equal(hatchSelectionWeight(-8), 1)
})

test("weighted draw uses Swift remainder walk without rerolls", () => {
  const caterpie = stubSpecies(10, 255, "caterpie")
  const mewtwo = stubSpecies(150, 3, "mewtwo")
  const pool = [caterpie, mewtwo]
  const alwaysZero = () => 0
  const justBeforeMewtwo = (exclusiveMax: number) => {
    assert.equal(exclusiveMax, 258)
    return 254
  }
  const firstMewtwoSlot = (exclusiveMax: number) => {
    assert.equal(exclusiveMax, 258)
    return 255
  }

  assert.deepEqual(rollHatch(pool, alwaysZero), hatchLineFromSpecies(caterpie))
  assert.deepEqual(rollHatch(pool, justBeforeMewtwo), hatchLineFromSpecies(caterpie))
  assert.deepEqual(rollHatch(pool, firstMewtwoSlot), hatchLineFromSpecies(mewtwo))
})

test("random integer is taken modulo the total weight", () => {
  const caterpie = stubSpecies(10, 255, "caterpie")
  const mewtwo = stubSpecies(150, 3, "mewtwo")
  assert.deepEqual(
    rollHatch([caterpie, mewtwo], () => 255 + 258),
    hatchLineFromSpecies(mewtwo)
  )
})

test("rollHatch on the static catalog uses the same HatchLine as resolve", () => {
  const catalog = listBaseSpecies()
  const first = catalog[0]
  assert.ok(first)
  assert.deepEqual(rollHatch(catalog, () => 0), hatchLineFromSpecies(first))
})
