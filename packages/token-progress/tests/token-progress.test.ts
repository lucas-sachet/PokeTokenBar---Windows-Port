import assert from "node:assert/strict"
import { test } from "node:test"
import { eggHatchThreshold } from "../src/constants.js"
import { calculateTokenProgress } from "../src/token-progress.js"
import type { CompanionGrowthInput, UsageSnapshot } from "../src/types.js"

const emptySnapshot: UsageSnapshot = { totalTokens: 0 }

function egg(eggUsage: number): CompanionGrowthInput {
  return {
    isEgg: true,
    eggUsage,
    usedAtStage: 0,
    rarity: "common",
    totalForms: 3,
    stageIndex: 0,
  }
}

function mon(
  usedAtStage: number,
  extras: Partial<CompanionGrowthInput> = {}
): CompanionGrowthInput {
  return {
    isEgg: false,
    eggUsage: 0,
    usedAtStage,
    rarity: "common",
    totalForms: 3,
    stageIndex: 0,
    ...extras,
  }
}

test("empty egg has zero xp and level 0", () => {
  const progress = calculateTokenProgress(emptySnapshot, egg(0))
  assert.equal(progress.level, 0)
  assert.equal(progress.xp, 0)
  assert.equal(progress.currentLevelXp, 0)
  assert.equal(progress.nextLevelXp, eggHatchThreshold)
  assert.equal(progress.progressPercent, 0)
  assert.equal(progress.tokensToNext, eggHatchThreshold)
  assert.equal(progress.totalTokens, 0)
})

test("egg below hatch threshold reports partial progress", () => {
  const progress = calculateTokenProgress({ totalTokens: 99 }, egg(2_500_000))
  assert.equal(progress.level, 0)
  assert.equal(progress.xp, 2_500_000)
  assert.equal(progress.progressPercent, 50)
  assert.equal(progress.tokensToNext, 2_500_000)
  assert.equal(progress.totalTokens, 99)
})

test("egg exactly at 5M is 100 percent without hatching", () => {
  const progress = calculateTokenProgress(emptySnapshot, egg(5_000_000))
  assert.equal(progress.level, 0)
  assert.equal(progress.xp, 5_000_000)
  assert.equal(progress.progressPercent, 100)
  assert.equal(progress.tokensToNext, 0)
})

test("common 3-form stage 0 uses 125M as nextLevelXp", () => {
  const below = calculateTokenProgress(emptySnapshot, mon(124_999_999))
  assert.equal(below.level, 1)
  assert.equal(below.nextLevelXp, 125_000_000)
  assert.equal(below.tokensToNext, 1)
  assert.ok(below.progressPercent < 100)

  const exact = calculateTokenProgress(emptySnapshot, mon(125_000_000))
  assert.equal(exact.progressPercent, 100)
  assert.equal(exact.tokensToNext, 0)
  assert.equal(exact.level, 1)
})

test("common 3-form later stages use 250M and 375M", () => {
  const stage1 = calculateTokenProgress(emptySnapshot, mon(250_000_000, { stageIndex: 1 }))
  assert.equal(stage1.level, 2)
  assert.equal(stage1.nextLevelXp, 250_000_000)
  assert.equal(stage1.progressPercent, 100)

  const stage2 = calculateTokenProgress(emptySnapshot, mon(187_500_000, { stageIndex: 2 }))
  assert.equal(stage2.level, 3)
  assert.equal(stage2.nextLevelXp, 375_000_000)
  assert.equal(stage2.progressPercent, 50)
  assert.equal(stage2.tokensToNext, 187_500_000)
})

test("uncommon rare and legendary thresholds drive nextLevelXp", () => {
  assert.equal(
    calculateTokenProgress(emptySnapshot, mon(0, { rarity: "uncommon" })).nextLevelXp,
    312_500_000
  )
  assert.equal(
    calculateTokenProgress(emptySnapshot, mon(0, { rarity: "rare" })).nextLevelXp,
    500_000_000
  )
  assert.equal(
    calculateTokenProgress(emptySnapshot, mon(0, { rarity: "legendary" })).nextLevelXp,
    1_000_000_000
  )
})

test("billion-scale usedAtStage clamps progress at 100", () => {
  const progress = calculateTokenProgress(emptySnapshot, mon(9_000_000_000, { rarity: "legendary" }))
  assert.equal(progress.xp, 9_000_000_000)
  assert.equal(progress.progressPercent, 100)
  assert.equal(progress.tokensToNext, 0)
})

test("snapshot totalTokens is context only and does not change xp or progress", () => {
  const growth = mon(10_000_000)
  const a = calculateTokenProgress({ totalTokens: 0 }, growth)
  const b = calculateTokenProgress({ totalTokens: 196_693_303 }, growth)
  assert.equal(a.xp, b.xp)
  assert.equal(a.level, b.level)
  assert.equal(a.currentLevelXp, b.currentLevelXp)
  assert.equal(a.nextLevelXp, b.nextLevelXp)
  assert.equal(a.progressPercent, b.progressPercent)
  assert.equal(a.tokensToNext, b.tokensToNext)
  assert.equal(a.totalTokens, 0)
  assert.equal(b.totalTokens, 196_693_303)
})

test("calculateTokenProgress is deterministic", () => {
  const growth = mon(40_000_000)
  const snapshot = { totalTokens: 12 }
  assert.deepEqual(calculateTokenProgress(snapshot, growth), calculateTokenProgress(snapshot, growth))
})
