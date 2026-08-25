import assert from "node:assert/strict"
import { test } from "node:test"
import { eggHatchThreshold } from "../src/constants.js"
import {
  applyGrowthUsage,
  currentSpeciesID,
  hatch,
} from "../src/growth-machine.js"
import { calculateTokenProgress } from "../src/token-progress.js"
import { toCompanionGrowthInput } from "../src/apply-usage-delta.js"
import { graduationTotal, phaseThreshold } from "../src/growth.js"
import type { CompanionGrowthState, HatchLine } from "../src/types.js"

const commonThreeForms: HatchLine = { rarity: "common", totalForms: 3 }
const commonOneForm: HatchLine = { rarity: "common", totalForms: 1 }

const stage0 = phaseThreshold("common", 3, 0)
const stage1 = phaseThreshold("common", 3, 1)
const stage2 = phaseThreshold("common", 3, 2)

function egg(eggUsage: number, usedSinceInstall = eggUsage): CompanionGrowthState {
  return { usedSinceInstall, eggUsage }
}

test("hatch at exactly 5M creates stage 0 with zero usedAtStage", () => {
  const growth = egg(eggHatchThreshold)
  const next = hatch(growth, commonThreeForms)
  assert.equal(growth.eggUsage, eggHatchThreshold)
  assert.equal(next.eggUsage, 0)
  assert.equal(next.active?.stageIndex, 0)
  assert.equal(next.active?.usedAtStage, 0)
  assert.equal(next.active?.rarity, "common")
  assert.equal(next.active?.totalForms, 3)
  assert.equal(next.usedSinceInstall, eggHatchThreshold)
})

test("hatch overflow of 1 carries onto stage 0", () => {
  const next = hatch(egg(eggHatchThreshold + 1), commonThreeForms)
  assert.equal(next.eggUsage, 0)
  assert.equal(next.active?.stageIndex, 0)
  assert.equal(next.active?.usedAtStage, 1)
  assert.equal(next.usedSinceInstall, eggHatchThreshold + 1)
})

test("hatch overflow that crosses 125M evolves immediately with carry", () => {
  const overflow = stage0 + 40
  const next = hatch(egg(eggHatchThreshold + overflow), commonThreeForms)
  assert.equal(next.active?.stageIndex, 1)
  assert.equal(next.active?.usedAtStage, 40)
  assert.equal(next.eggUsage, 0)
  assert.equal(next.usedSinceInstall, eggHatchThreshold + overflow)
})

test("huge hatch overflow can graduate and leave a fresh egg without losing usedSinceInstall", () => {
  const overflow = stage0 + stage1 + stage2 + 10
  const usedSinceInstall = eggHatchThreshold + overflow
  const next = hatch(egg(usedSinceInstall), commonThreeForms)
  assert.equal(next.active, null)
  assert.equal(next.eggUsage, 0)
  assert.equal(next.usedSinceInstall, usedSinceInstall)
})

test("hatch below 5M is a no-op and does not mutate the input", () => {
  const growth = egg(eggHatchThreshold - 1)
  const frozen = structuredClone(growth)
  const next = hatch(growth, commonThreeForms)
  assert.deepEqual(next, growth)
  assert.deepEqual(growth, frozen)
  assert.equal(next.active, undefined)
})

test("hatch does not replace an existing companion", () => {
  const growth: CompanionGrowthState = {
    usedSinceInstall: 9,
    eggUsage: eggHatchThreshold * 2,
    active: { rarity: "rare", totalForms: 2, stageIndex: 0, usedAtStage: 3 },
  }
  const next = hatch(growth, commonThreeForms)
  assert.equal(next.active?.rarity, "rare")
  assert.equal(next.active?.usedAtStage, 3)
  assert.equal(next.eggUsage, eggHatchThreshold * 2)
})

test("applyGrowthUsage on an egg still only incubates", () => {
  const next = applyGrowthUsage(egg(10), 20)
  assert.equal(next.eggUsage, 30)
  assert.equal(next.usedSinceInstall, 30)
  assert.equal(next.active, undefined)
})

test("applyGrowthUsage delta <= 0 is a no-op without mutation", () => {
  const growth: CompanionGrowthState = {
    usedSinceInstall: 8,
    eggUsage: 0,
    active: { rarity: "common", totalForms: 3, stageIndex: 0, usedAtStage: 50 },
  }
  const frozen = structuredClone(growth)
  assert.deepEqual(applyGrowthUsage(growth, 0), growth)
  assert.deepEqual(applyGrowthUsage(growth, -1), growth)
  assert.deepEqual(growth, frozen)
  growth.active!.usedAtStage = 1
  assert.equal(frozen.active?.usedAtStage, 50)
})

test("common 3-form evolve at exact 125M carries zero", () => {
  const hatched = hatch(egg(eggHatchThreshold), commonThreeForms)
  const next = applyGrowthUsage(hatched, stage0)
  assert.equal(next.active?.stageIndex, 1)
  assert.equal(next.active?.usedAtStage, 0)
  assert.equal(next.usedSinceInstall, eggHatchThreshold + stage0)
})

test("common 3-form evolve carries overflow into the next stage", () => {
  const hatched = hatch(egg(eggHatchThreshold), commonThreeForms)
  const next = applyGrowthUsage(hatched, stage0 + 7)
  assert.equal(next.active?.stageIndex, 1)
  assert.equal(next.active?.usedAtStage, 7)
})

test("one claimed delta can evolve twice", () => {
  const hatched = hatch(egg(eggHatchThreshold), commonThreeForms)
  const next = applyGrowthUsage(hatched, stage0 + stage1 + 9)
  assert.equal(next.active?.stageIndex, 2)
  assert.equal(next.active?.usedAtStage, 9)
})

test("crossing 250M and 375M uses the Swift phase thresholds", () => {
  assert.equal(stage0, 125_000_000)
  assert.equal(stage1, 250_000_000)
  assert.equal(stage2, 375_000_000)
  const hatched = hatch(egg(eggHatchThreshold), commonThreeForms)
  const mid = applyGrowthUsage(hatched, stage0)
  const late = applyGrowthUsage(mid, stage1)
  assert.equal(late.active?.stageIndex, 2)
  const done = applyGrowthUsage(late, stage2)
  assert.equal(done.active, null)
  assert.equal(done.eggUsage, 0)
})

test("single-form companion graduates at graduationTotal with no intermediate evolve", () => {
  const hatched = hatch(egg(eggHatchThreshold), commonOneForm)
  const next = applyGrowthUsage(hatched, graduationTotal("common"))
  assert.equal(hatched.active?.stageIndex, 0)
  assert.equal(next.active, null)
  assert.equal(next.eggUsage, 0)
  assert.equal(next.usedSinceInstall, eggHatchThreshold + graduationTotal("common"))
})

test("graduation keeps usedSinceInstall and resets eggUsage", () => {
  const hatched = hatch(egg(eggHatchThreshold), commonThreeForms)
  const next = applyGrowthUsage(hatched, stage0 + stage1 + stage2)
  assert.equal(next.active, null)
  assert.equal(next.eggUsage, 0)
  assert.equal(next.usedSinceInstall, eggHatchThreshold + stage0 + stage1 + stage2)
})

test("toCompanionGrowthInput and TokenProgress follow the new stage after evolve", () => {
  const hatched = hatch(egg(eggHatchThreshold), commonThreeForms)
  const evolved = applyGrowthUsage(hatched, stage0 + 2_000_000)
  const input = toCompanionGrowthInput(evolved)
  assert.equal(input.isEgg, false)
  assert.equal(input.stageIndex, 1)
  assert.equal(input.usedAtStage, 2_000_000)
  const progress = calculateTokenProgress({ totalTokens: 1 }, input)
  assert.equal(progress.level, 2)
  assert.equal(progress.xp, 2_000_000)
  assert.equal(progress.nextLevelXp, stage1)
})

test("hatch and applyGrowthUsage are deterministic and do not mutate inputs", () => {
  const growth = egg(eggHatchThreshold + stage0 + 3)
  const frozen = structuredClone(growth)
  assert.deepEqual(hatch(growth, commonThreeForms), hatch(growth, commonThreeForms))
  const hatched = hatch(egg(eggHatchThreshold), commonThreeForms)
  const hatchedFrozen = structuredClone(hatched)
  assert.deepEqual(applyGrowthUsage(hatched, 99), applyGrowthUsage(hatched, 99))
  assert.deepEqual(growth, frozen)
  assert.deepEqual(hatched, hatchedFrozen)
})

test("hatch with a species path keeps baseID and evolves along real IDs", () => {
  const bulbasaurLine: HatchLine = {
    rarity: "rare",
    totalForms: 3,
    baseID: 1,
    pathIDs: [1, 2, 3],
    plannedPathIDs: [1, 2, 3],
    shiny: true,
    nature: "jolly",
  }
  const hatched = hatch(egg(eggHatchThreshold), bulbasaurLine)
  assert.equal(hatched.active?.baseID, 1)
  assert.deepEqual(hatched.active?.pathIDs, [1])
  assert.deepEqual(hatched.active?.plannedPathIDs, [1, 2, 3])
  assert.equal(hatched.active?.shiny, true)
  assert.equal(hatched.active?.nature, "jolly")
  assert.equal(currentSpeciesID(hatched.active!), 1)

  const ivysaur = applyGrowthUsage(hatched, phaseThreshold("rare", 3, 0))
  assert.equal(ivysaur.active?.stageIndex, 1)
  assert.equal(currentSpeciesID(ivysaur.active!), 2)
  assert.deepEqual(ivysaur.active?.pathIDs, [1, 2])
  assert.deepEqual(ivysaur.active?.plannedPathIDs, [1, 2, 3])
  assert.equal(ivysaur.active?.shiny, true)
  assert.equal(ivysaur.active?.nature, "jolly")

  const venusaur = applyGrowthUsage(ivysaur, phaseThreshold("rare", 3, 1))
  assert.equal(currentSpeciesID(venusaur.active!), 3)
  assert.deepEqual(venusaur.active?.pathIDs, [1, 2, 3])
  assert.equal(venusaur.active?.shiny, true)
  assert.equal(venusaur.active?.nature, "jolly")

  const graduated = applyGrowthUsage(venusaur, phaseThreshold("rare", 3, 2))
  assert.equal(graduated.active, null)
})
