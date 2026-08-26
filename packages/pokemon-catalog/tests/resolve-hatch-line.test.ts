import assert from "node:assert/strict"
import { test } from "node:test"
import { graduationTotal } from "@poketokenbar/token-progress"
import { getBaseSpecies, getSpeciesName, hatchLineFromSpecies, resolveHatchLine } from "../src/resolve-hatch-line.js"

test("getSpeciesName resolves evolved forms from the catalog tree", () => {
  assert.equal(getSpeciesName(1), "bulbasaur")
  assert.equal(getSpeciesName(11), "metapod")
  assert.equal(getSpeciesName(3), "venusaur")
  assert.equal(getSpeciesName(99_999), null)
})

test("bulbasaur hatch line uses Swift rarity and tree depth", () => {
  assert.deepEqual(resolveHatchLine(1), {
    rarity: "rare",
    totalForms: 3,
    baseID: 1,
    pathIDs: [1, 2, 3],
    plannedPathIDs: [1, 2, 3],
  })
})

test("caterpie is the common 3-form hatch line matching the old fixture shape", () => {
  assert.deepEqual(resolveHatchLine(10), {
    rarity: "common",
    totalForms: 3,
    baseID: 10,
    pathIDs: [10, 11, 12],
    plannedPathIDs: [10, 11, 12],
  })
})

test("rattata is a common 2-form line", () => {
  assert.deepEqual(resolveHatchLine(19), {
    rarity: "common",
    totalForms: 2,
    baseID: 19,
    pathIDs: [19, 20],
    plannedPathIDs: [19, 20],
  })
})

test("unown 1-form still has a graduation total for its rarity", () => {
  const hatchLine = resolveHatchLine(201)
  assert.deepEqual(hatchLine, {
    rarity: "common",
    totalForms: 1,
    baseID: 201,
    pathIDs: [201],
    plannedPathIDs: [201],
  })
  assert.equal(graduationTotal(hatchLine!.rarity), 750_000_000)
})

test("mewtwo is legendary from the flag not from looking like a high capture_rate common", () => {
  const mewtwo = getBaseSpecies(150)
  assert.equal(mewtwo?.isLegendary, true)
  assert.equal(mewtwo?.captureRate, 3)
  assert.deepEqual(hatchLineFromSpecies(mewtwo!), {
    rarity: "legendary",
    totalForms: 1,
    baseID: 150,
    pathIDs: [150],
    plannedPathIDs: [150],
  })
  assert.deepEqual(resolveHatchLine(150), {
    rarity: "legendary",
    totalForms: 1,
    baseID: 150,
    pathIDs: [150],
    plannedPathIDs: [150],
  })
})

test("unknown base id returns null so the caller can keep the egg", () => {
  assert.equal(resolveHatchLine(0), null)
  assert.equal(resolveHatchLine(9999), null)
  assert.equal(resolveHatchLine(132), null)
  assert.equal(getBaseSpecies(25), null)
})
