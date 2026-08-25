import assert from "node:assert/strict"
import { test } from "node:test"
import { hatchLineFromSpecies, listBaseSpecies, rarityFrom } from "@poketokenbar/pokemon-catalog"
import {
  hatchEventKind,
  hatchRarityWeightsForEvent,
  hatchSelectionWeight,
  rollHatch,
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

test("empty candidate pool keeps the egg", () => {
  assert.equal(rollHatch([], () => 0), null)
})

test("a single candidate always hatches that species", () => {
  const unown = stubSpecies(201, 225, "unown")
  const line = rollHatch([unown], () => 99)
  assert.deepEqual(line, hatchLineFromSpecies(unown))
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

  const firstRarityDraw = (exclusiveMax: number) => {
    assert.equal(exclusiveMax, rarityTotal)
    return 0
  }
  const speciesDrawAfterCommon = (exclusiveMax: number) => {
    assert.equal(exclusiveMax, 255)
    return 0
  }
  let rarityStep = 0
  const twoStepCommonDraw = (exclusiveMax: number) => {
    rarityStep += 1
    return rarityStep === 1 ? firstRarityDraw(exclusiveMax) : speciesDrawAfterCommon(exclusiveMax)
  }

  assert.deepEqual(rollHatch(pool, twoStepCommonDraw), hatchLineFromSpecies(caterpie))
  assert.deepEqual(rollHatch(pool, queuedDraws([16, 0])), hatchLineFromSpecies(caterpie))
  assert.deepEqual(rollHatch(pool, queuedDraws([17, 0])), hatchLineFromSpecies(mewtwo))
})

test("capture_rate still weights species that share a rarity", () => {
  const caterpie = stubSpecies(10, 255, "caterpie")
  const rattata = stubSpecies(19, 255, "rattata")
  const unown = stubSpecies(201, 225, "unown")
  const pool = [caterpie, rattata, unown]
  assert.equal(hatchSelectionWeight(255), 255)
  assert.equal(hatchSelectionWeight(225), 225)

  assert.deepEqual(rollHatch(pool, queuedDraws([0, 0])), hatchLineFromSpecies(caterpie))
  assert.deepEqual(rollHatch(pool, queuedDraws([0, 254])), hatchLineFromSpecies(caterpie))
  assert.deepEqual(rollHatch(pool, queuedDraws([0, 255])), hatchLineFromSpecies(rattata))
  assert.deepEqual(rollHatch(pool, queuedDraws([0, 510])), hatchLineFromSpecies(unown))
})

test("uncommon sits between common and rare in the economy walk", () => {
  const caterpie = stubSpecies(10, 255, "caterpie")
  const oddish = stubSpecies(43, 100, "oddish")
  const bulbasaur = stubSpecies(1, 45, "bulbasaur")
  const mewtwo = stubSpecies(150, 3, "mewtwo", { isLegendary: true })
  const pool = [caterpie, oddish, bulbasaur, mewtwo]

  assert.deepEqual(rollHatch(pool, queuedDraws([16, 0])), hatchLineFromSpecies(caterpie))
  assert.deepEqual(rollHatch(pool, queuedDraws([17, 0])), hatchLineFromSpecies(oddish))
  assert.deepEqual(rollHatch(pool, queuedDraws([25, 0])), hatchLineFromSpecies(oddish))
  assert.deepEqual(rollHatch(pool, queuedDraws([26, 0])), hatchLineFromSpecies(bulbasaur))
  assert.deepEqual(rollHatch(pool, queuedDraws([28, 0])), hatchLineFromSpecies(bulbasaur))
  assert.deepEqual(rollHatch(pool, queuedDraws([29, 0])), hatchLineFromSpecies(mewtwo))
})

test("empty rarity buckets are omitted from the economy roll", () => {
  const mewtwo = stubSpecies(150, 3, "mewtwo", { isLegendary: true })
  const line = rollHatch([mewtwo], queuedDraws([0, 0]))
  assert.deepEqual(line, hatchLineFromSpecies(mewtwo))
  assert.equal(line?.rarity, "legendary")
})

test("rollHatch on the static catalog uses the same HatchLine as resolve", () => {
  const catalog = listBaseSpecies()
  const firstCommon = catalog.find(
    (species) => rarityFrom(species.captureRate, species.isLegendary, species.isMythical) === "common"
  )
  assert.ok(firstCommon)
  assert.deepEqual(rollHatch(catalog, queuedDraws([0, 0])), hatchLineFromSpecies(firstCommon))
})
