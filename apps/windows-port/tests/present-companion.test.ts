import assert from "node:assert/strict"
import { test } from "node:test"
import type { CompanionSnapshot } from "../src/progress/refresh-companion.js"
import { presentCompanion } from "../src/ui/present-companion.js"

function eggSnapshot(): CompanionSnapshot {
  return {
    progress: {
      totalTokens: 209_379_466,
      xp: 2_319_668,
      level: 0,
      currentLevelXp: 2_319_668,
      nextLevelXp: 5_000_000,
      progressPercent: 46,
      tokensToNext: 2_680_332,
    },
    growth: {
      usedSinceInstall: 2_319_668,
      eggUsage: 2_319_668,
    },
  }
}

test("presenter maps TokenProgress onto the egg window copy", () => {
  const view = presentCompanion(eggSnapshot())
  assert.equal(view.isEgg, true)
  assert.equal(view.glyph, "🥚")
  assert.equal(view.title, "EGG")
  assert.equal(view.progressPercent, 46)
  assert.equal(view.xpText, "2,319,668 XP")
  assert.equal(view.remainingText, "2,680,332 to hatch")
  assert.equal(view.tokensText, "209,379,466 tokens")
})

test("presenter does not invent XP when a companion is active", () => {
  const view = presentCompanion({
    progress: {
      totalTokens: 10,
      xp: 40,
      level: 2,
      currentLevelXp: 40,
      nextLevelXp: 250_000_000,
      progressPercent: 0,
      tokensToNext: 249_999_960,
    },
    growth: {
      usedSinceInstall: 130_000_000,
      eggUsage: 0,
      active: {
        rarity: "common",
        totalForms: 3,
        stageIndex: 1,
        usedAtStage: 40,
        baseID: 10,
        pathIDs: [10, 11],
        plannedPathIDs: [10, 11, 12],
      },
    },
  })
  assert.equal(view.isEgg, false)
  assert.equal(view.title, "STAGE 2")
  assert.equal(view.remainingText, "249,999,960 to next")
  assert.equal(view.xpText, "40 XP")
})
