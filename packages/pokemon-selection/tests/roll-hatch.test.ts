import assert from "node:assert/strict"
import { test } from "node:test"
import { hatchLineFromSpecies, listBaseSpecies, rarityFrom } from "@poketokenbar/pokemon-catalog"
import type { HatchLine } from "@poketokenbar/token-progress"
import {
  hatchEventKind,
  hatchRarityWeightsForEvent,
  hatchSelectionWeight,
  pickNature,
  rollHatch,
  rollsShiny,
} from "../src/index.js"
import { stubSpecies } from "./stub-species.js"

function queuedDraws(draws: number[]): (exclusiveMax: number) => number {
  let drawIndex = 0
  return () => {
    const draw = draws[drawIndex]
    drawIndex += 1
    return draw ?? 0
  }
}

function notShinyHardyDraws(rarityAndSpecies: number[]): number[] {
  return [...rarityAndSpecies, 1, 0]
}

function speciesFields(line: HatchLine) {
  const { shiny, nature, ...species } = line
  return species
}

function assertRolledAs(actual: HatchLine | null, expectedSpecies: HatchLine) {
  assert.ok(actual)
  assert.deepEqual(speciesFields(actual), expectedSpecies)
  assert.equal(actual.shiny, false)
  assert.equal(actual.nature, "hardy")
}

test("empty candidate pool keeps the egg", () => {
  assert.equal(rollHatch([], () => 0), null)
})

test("a single candidate always hatches that species", () => {
  const unown = stubSpecies(201, 225, "unown")
  assertRolledAs(rollHatch([unown], queuedDraws(notShinyHardyDraws([0, 0]))), hatchLineFromSpecies(unown))
})

test("standard hatch economy is common 17, uncommon 9, rare 3, legendary 1", () => {
  assert.deepEqual(hatchRarityWeightsForEvent(hatchEventKind.standard), {
    common: 17,
    uncommon: 9,
    rare: 3,
    legendary: 1,
  })
})

test("rarity economy is rolled before capture_rate inside the bucket", () => {
  const caterpie = stubSpecies(10, 255, "caterpie")
  const mewtwo = stubSpecies(150, 3, "mewtwo", { isLegendary: true })
  const pool = [caterpie, mewtwo]
  const rarityTotal = 17 + 1
  let rarityStep = 0
  const twoStepCommonDraw = (exclusiveMax: number) => {
    rarityStep += 1
    if (rarityStep === 1) {
      assert.equal(exclusiveMax, rarityTotal)
      return 0
    }
    if (rarityStep === 2) {
      assert.equal(exclusiveMax, 255)
      return 0
    }
    if (rarityStep === 3) {
      assert.equal(exclusiveMax, 64)
      return 1
    }
    assert.equal(exclusiveMax, 25)
    return 0
  }

  assertRolledAs(rollHatch(pool, twoStepCommonDraw), hatchLineFromSpecies(caterpie))
  assertRolledAs(rollHatch(pool, queuedDraws(notShinyHardyDraws([16, 0]))), hatchLineFromSpecies(caterpie))
  assertRolledAs(rollHatch(pool, queuedDraws(notShinyHardyDraws([17, 0]))), hatchLineFromSpecies(mewtwo))
})

test("capture_rate still weights species that share a rarity", () => {
  const caterpie = stubSpecies(10, 255, "caterpie")
  const rattata = stubSpecies(19, 255, "rattata")
  const unown = stubSpecies(201, 225, "unown")
  const pool = [caterpie, rattata, unown]
  assert.equal(hatchSelectionWeight(255), 255)
  assert.equal(hatchSelectionWeight(225), 225)

  assertRolledAs(rollHatch(pool, queuedDraws(notShinyHardyDraws([0, 0]))), hatchLineFromSpecies(caterpie))
  assertRolledAs(rollHatch(pool, queuedDraws(notShinyHardyDraws([0, 254]))), hatchLineFromSpecies(caterpie))
  assertRolledAs(rollHatch(pool, queuedDraws(notShinyHardyDraws([0, 255]))), hatchLineFromSpecies(rattata))
  assertRolledAs(rollHatch(pool, queuedDraws(notShinyHardyDraws([0, 510]))), hatchLineFromSpecies(unown))
})

test("uncommon sits between common and rare in the economy walk", () => {
  const caterpie = stubSpecies(10, 255, "caterpie")
  const oddish = stubSpecies(43, 100, "oddish")
  const bulbasaur = stubSpecies(1, 45, "bulbasaur")
  const mewtwo = stubSpecies(150, 3, "mewtwo", { isLegendary: true })
  const pool = [caterpie, oddish, bulbasaur, mewtwo]

  assertRolledAs(rollHatch(pool, queuedDraws(notShinyHardyDraws([16, 0]))), hatchLineFromSpecies(caterpie))
  assertRolledAs(rollHatch(pool, queuedDraws(notShinyHardyDraws([17, 0]))), hatchLineFromSpecies(oddish))
  assertRolledAs(rollHatch(pool, queuedDraws(notShinyHardyDraws([25, 0]))), hatchLineFromSpecies(oddish))
  assertRolledAs(rollHatch(pool, queuedDraws(notShinyHardyDraws([26, 0]))), hatchLineFromSpecies(bulbasaur))
  assertRolledAs(rollHatch(pool, queuedDraws(notShinyHardyDraws([28, 0]))), hatchLineFromSpecies(bulbasaur))
  assertRolledAs(rollHatch(pool, queuedDraws(notShinyHardyDraws([29, 0]))), hatchLineFromSpecies(mewtwo))
})

test("empty rarity buckets are omitted from the economy roll", () => {
  const mewtwo = stubSpecies(150, 3, "mewtwo", { isLegendary: true })
  const line = rollHatch([mewtwo], queuedDraws(notShinyHardyDraws([0, 0])))
  assertRolledAs(line, hatchLineFromSpecies(mewtwo))
  assert.equal(line?.rarity, "legendary")
})

test("rollHatch on the static catalog uses the same species line as resolve", () => {
  const catalog = listBaseSpecies()
  const firstCommon = catalog.find(
    (species) => rarityFrom(species.captureRate, species.isLegendary, species.isMythical) === "common"
  )
  assert.ok(firstCommon)
  assertRolledAs(rollHatch(catalog, queuedDraws(notShinyHardyDraws([0, 0]))), hatchLineFromSpecies(firstCommon))
})

test("shiny is 1 in 64 and nature is one of the 25 Swift natures", () => {
  const unown = stubSpecies(201, 225, "unown")
  const shinyHardy = rollHatch([unown], queuedDraws([0, 0, 0, 0]))
  const jolly = rollHatch([unown], queuedDraws([0, 0, 1, 13]))
  assert.equal(rollsShiny(0), true)
  assert.equal(rollsShiny(1), false)
  assert.equal(pickNature(13), "jolly")
  assert.equal(shinyHardy?.shiny, true)
  assert.equal(shinyHardy?.nature, "hardy")
  assert.equal(jolly?.shiny, false)
  assert.equal(jolly?.nature, "jolly")
})
