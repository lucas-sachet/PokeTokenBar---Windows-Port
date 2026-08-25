import assert from "node:assert/strict"
import { test } from "node:test"
import { getSpeciesName } from "@poketokenbar/pokemon-catalog"
import { presentCompanion } from "../src/ui/present-companion.js"
import { presentTraySummary } from "../src/ui/present-tray-summary.js"
import type { CompanionSnapshot } from "../src/progress/refresh-companion.js"

test("tray summary maps the egg presenter without new XP rules", () => {
  const summary = presentTraySummary(
    presentCompanion(
      {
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
      },
      { speciesName: getSpeciesName }
    )
  )
  assert.equal(summary.tooltip, "EGG 46%")
  assert.equal(summary.headline, "🥚 EGG")
  assert.equal(summary.detail, "2,680,332 to hatch")
})

test("tray summary follows hatched MonState title and stage text", () => {
  const snapshot: CompanionSnapshot = {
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
  }
  const summary = presentTraySummary(presentCompanion(snapshot, { speciesName: getSpeciesName }))
  assert.equal(summary.tooltip, "Metapod 2 / 3")
  assert.equal(summary.headline, "◆ Metapod")
  assert.equal(summary.detail, "249,999,960 to next")
})
