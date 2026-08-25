import assert from "node:assert/strict"
import { test } from "node:test"
import {
  applyUsageDelta,
  emptyCompanionGrowthState,
  toCompanionGrowthInput,
} from "../src/apply-usage-delta.js"

test("empty growth stays empty when delta is zero", () => {
  const growth = emptyCompanionGrowthState()
  const next = applyUsageDelta(growth, 0)
  assert.deepEqual(next, { usedSinceInstall: 0, eggUsage: 0 })
  assert.deepEqual(growth, { usedSinceInstall: 0, eggUsage: 0 })
})

test("positive delta increments usedSinceInstall and eggUsage", () => {
  const growth = { usedSinceInstall: 1_000, eggUsage: 1_000 }
  const next = applyUsageDelta(growth, 10_000_000)
  assert.equal(next.usedSinceInstall, 10_001_000)
  assert.equal(next.eggUsage, 10_001_000)
  assert.equal(growth.usedSinceInstall, 1_000)
  assert.equal(growth.eggUsage, 1_000)
})

test("negative or non-finite delta does not change growth", () => {
  const growth = { usedSinceInstall: 40, eggUsage: 40 }
  assert.deepEqual(applyUsageDelta(growth, -5), growth)
  assert.deepEqual(applyUsageDelta(growth, Number.NaN), growth)
})

test("applyUsageDelta does not hatch or write usedAtStage", () => {
  const next = applyUsageDelta(emptyCompanionGrowthState(), 6_000_000)
  const input = toCompanionGrowthInput(next)
  assert.equal(input.isEgg, true)
  assert.equal(input.usedAtStage, 0)
  assert.equal(input.eggUsage, 6_000_000)
})

test("applyUsageDelta is deterministic", () => {
  const growth = { usedSinceInstall: 2, eggUsage: 2 }
  assert.deepEqual(applyUsageDelta(growth, 8), applyUsageDelta(growth, 8))
})
