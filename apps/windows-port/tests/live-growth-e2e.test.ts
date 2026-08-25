import assert from "node:assert/strict"
import { mkdtemp } from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import { test } from "node:test"
import { resolveHatchLine } from "@poketokenbar/pokemon-catalog"
import {
  currentSpeciesID,
  eggHatchThreshold,
  isPokemonNature,
  phaseThreshold,
} from "@poketokenbar/token-progress"
import { createJsonProgressStateStore } from "../src/persistence/json-progress-state-store.js"
import { refreshProgress } from "../src/progress/refresh-progress.js"
import { selectLiveHatchLine } from "../src/progress/select-live-hatch-line.js"
import type { UsageSnapshot } from "../src/usage/usage-provider.js"

const periodA = "2026-08-12T13:45:54.000Z"

function snapshot(totalTokens: number): UsageSnapshot {
  return {
    periodStart: new Date(periodA),
    periodEnd: new Date("2026-09-12T13:45:54.000Z"),
    inputTokens: 0,
    outputTokens: 0,
    cacheWriteTokens: 0,
    cacheReadTokens: 0,
    totalTokens,
    totalCostCents: 0,
    models: [],
  }
}

async function storeOnDisk() {
  const directory = await mkdtemp(path.join(os.tmpdir(), "ptb-live-e2e-"))
  const filePath = path.join(directory, "progress-state.json")
  return { filePath, progressStateStore: createJsonProgressStateStore(filePath) }
}

test("live CSPRNG hatch evolves along the plan, keeps identity, graduates, then hatches again", async () => {
  const { filePath } = await storeOnDisk()
  let rollCount = 0
  const selectHatchLine = () => {
    rollCount += 1
    return selectLiveHatchLine()
  }

  async function refreshFromDisk(claimedTokens: number) {
    const store = createJsonProgressStateStore(filePath)
    await refreshProgress({
      fetchSnapshot: async () => snapshot(claimedTokens),
      progressStateStore: store,
      selectHatchLine,
    })
    return store
  }

  await refreshFromDisk(0)
  assert.equal(rollCount, 0)

  let claimedTokens = eggHatchThreshold
  let store = await refreshFromDisk(claimedTokens)
  assert.equal(rollCount, 1)

  let growth = (await store.load())?.growth
  const hatched = growth?.active
  assert.ok(hatched)
  assert.ok(hatched.baseID !== undefined)
  const plannedPathIDs = hatched.plannedPathIDs
  assert.ok(plannedPathIDs !== undefined && plannedPathIDs.length >= 1)
  const catalogLine = resolveHatchLine(hatched.baseID)
  assert.deepEqual(plannedPathIDs, catalogLine?.plannedPathIDs)
  assert.deepEqual(hatched.pathIDs, [hatched.baseID])
  assert.equal(hatched.stageIndex, 0)
  assert.equal(currentSpeciesID(hatched), plannedPathIDs[0])
  assert.equal(hatched.rarity, catalogLine?.rarity)
  assert.equal(typeof hatched.shiny, "boolean")
  assert.ok(hatched.nature !== undefined && isPokemonNature(hatched.nature))
  const lockedShiny = hatched.shiny
  const lockedNature = hatched.nature
  const lockedBaseID = hatched.baseID
  const lockedRarity = hatched.rarity

  store = await refreshFromDisk(claimedTokens)
  assert.equal(rollCount, 1)
  assert.deepEqual((await store.load())?.growth.active, hatched)

  let lifetime = eggHatchThreshold
  for (let stageIndex = 0; stageIndex < plannedPathIDs.length - 1; stageIndex += 1) {
    const threshold = phaseThreshold(lockedRarity, plannedPathIDs.length, stageIndex)
    claimedTokens += threshold
    lifetime += threshold
    store = await refreshFromDisk(claimedTokens)
    growth = (await store.load())?.growth
    const active = growth?.active
    assert.ok(active)
    assert.equal(rollCount, 1)
    assert.equal(active.baseID, lockedBaseID)
    assert.equal(active.shiny, lockedShiny)
    assert.equal(active.nature, lockedNature)
    assert.deepEqual(active.plannedPathIDs, plannedPathIDs)
    assert.equal(active.stageIndex, stageIndex + 1)
    assert.deepEqual(active.pathIDs, plannedPathIDs.slice(0, stageIndex + 2))
    assert.equal(currentSpeciesID(active), plannedPathIDs[stageIndex + 1])
    assert.equal(growth?.usedSinceInstall, lifetime)
  }

  const lastThreshold = phaseThreshold(
    lockedRarity,
    plannedPathIDs.length,
    plannedPathIDs.length - 1
  )
  claimedTokens += lastThreshold
  lifetime += lastThreshold
  store = await refreshFromDisk(claimedTokens)
  growth = (await store.load())?.growth
  assert.equal(rollCount, 1)
  assert.equal(growth?.active, null)
  assert.equal(growth?.eggUsage, 0)
  assert.equal(growth?.usedSinceInstall, lifetime)

  store = await refreshFromDisk(claimedTokens)
  assert.equal(rollCount, 1)
  assert.equal((await store.load())?.growth.active, null)

  claimedTokens += eggHatchThreshold
  lifetime += eggHatchThreshold
  store = await refreshFromDisk(claimedTokens)
  assert.equal(rollCount, 2)
  const nextCompanion = (await store.load())?.growth.active
  assert.ok(nextCompanion)
  assert.ok(nextCompanion.baseID !== undefined)
  assert.equal(nextCompanion.stageIndex, 0)
  assert.deepEqual(nextCompanion.pathIDs, [nextCompanion.baseID])
  assert.deepEqual(nextCompanion.plannedPathIDs, resolveHatchLine(nextCompanion.baseID)?.plannedPathIDs)
  assert.equal(currentSpeciesID(nextCompanion), nextCompanion.plannedPathIDs?.[0])
  assert.ok(nextCompanion.nature !== undefined && isPokemonNature(nextCompanion.nature))
  assert.equal((await store.load())?.growth.usedSinceInstall, lifetime)
})
