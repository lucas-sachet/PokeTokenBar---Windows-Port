import assert from "node:assert/strict"
import { test } from "node:test"
import { getSpeciesName } from "@poketokenbar/pokemon-catalog"
import type { CompanionSnapshot } from "../src/progress/refresh-companion.js"
import { presentCompanion } from "../src/ui/present-companion.js"

function present(snapshot: CompanionSnapshot) {
  return presentCompanion(snapshot, { speciesName: getSpeciesName })
}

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
  const view = present(eggSnapshot())
  assert.equal(view.isEgg, true)
  assert.equal(view.glyph, "🥚")
  assert.equal(view.title, "EGG")
  assert.equal(view.progressPercent, 46)
  assert.equal(view.xpText, "2,319,668 XP")
  assert.equal(view.remainingText, "2,680,332 to hatch")
  assert.equal(view.compactRemainingText, "2.7M to hatch")
  assert.equal(view.progressPercentLabel, "46")
  assert.equal(view.tokensText, "209,379,466 tokens")
  assert.equal(view.stageText, "")
  assert.equal(
    view.spriteUrl,
    "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/egg.png"
  )
})

test("hatch visual follows growth.active not TokenProgress.level", () => {
  const eggDespiteLevel = present({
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
      usedSinceInstall: 0,
      eggUsage: 0,
    },
  })
  assert.equal(eggDespiteLevel.isEgg, true)
  assert.equal(eggDespiteLevel.glyph, "🥚")
  assert.equal(eggDespiteLevel.title, "EGG")
  assert.equal(eggDespiteLevel.remainingText, "249,999,960 to hatch")

  const hatched = present({
    progress: {
      totalTokens: 5_000_000,
      xp: 0,
      level: 0,
      currentLevelXp: 0,
      nextLevelXp: 125_000_000,
      progressPercent: 0,
      tokensToNext: 125_000_000,
    },
    growth: {
      usedSinceInstall: 5_000_000,
      eggUsage: 0,
      active: {
        rarity: "rare",
        totalForms: 3,
        stageIndex: 0,
        usedAtStage: 0,
        baseID: 1,
        pathIDs: [1],
        plannedPathIDs: [1, 2, 3],
      },
    },
  })
  assert.equal(hatched.isEgg, false)
  assert.equal(hatched.glyph, "◆")
  assert.equal(hatched.title, "Bulbasaur")
  assert.equal(hatched.remainingText, "125,000,000 to next")
  assert.equal(hatched.xpText, "0 XP")
  assert.equal(hatched.stageText, "1 / 3")
  assert.equal(
    hatched.spriteUrl,
    "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/1.png"
  )
})

test("evolution visual reads MonState.stageIndex not XP or path length", () => {
  const view = present({
    progress: {
      totalTokens: 10,
      xp: 40,
      level: 3,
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
        pathIDs: [10, 11, 12],
        plannedPathIDs: [10, 11, 12],
      },
    },
  })
  assert.equal(view.isEgg, false)
  assert.equal(view.title, "Metapod")
  assert.equal(view.stageText, "2 / 3")
  assert.equal(view.xpText, "40 XP")
  assert.equal(view.remainingText, "249,999,960 to next")
  assert.equal(
    view.spriteUrl,
    "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/11.png"
  )
})

