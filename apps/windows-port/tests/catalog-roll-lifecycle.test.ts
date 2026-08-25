import assert from "node:assert/strict"
import { mkdtemp } from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import { test } from "node:test"
import { listBaseSpecies, resolveHatchLine } from "@poketokenbar/pokemon-catalog"
import { hatchSelectionWeight, rollHatch } from "@poketokenbar/pokemon-selection"
import {
  currentSpeciesID,
  eggHatchThreshold,
  phaseThreshold,
  type HatchLine,
} from "@poketokenbar/token-progress"
import { createJsonProgressStateStore } from "../src/persistence/json-progress-state-store.js"
import { refreshProgress } from "../src/progress/refresh-progress.js"
import type { UsageSnapshot } from "../src/usage/usage-provider.js"

const periodStart = "2026-08-12T13:45:54.000Z"

function snapshot(totalTokens: number): UsageSnapshot {
  return {
    periodStart: new Date(periodStart),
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
  const directory = await mkdtemp(path.join(os.tmpdir(), "ptb-catalog-roll-"))
  const filePath = path.join(directory, "progress-state.json")
  return { filePath, progressStateStore: createJsonProgressStateStore(filePath) }
}

function catalogDrawOffsetForBase(baseId: number): number {
  let offset = 0
  for (const species of listBaseSpecies()) {
    const weight = hatchSelectionWeight(species.captureRate)
    if (species.id === baseId) return offset
    offset += weight
  }
  throw new Error(`catalog has no base ${baseId}`)
}

function hatchLineFromCatalogRoll(baseId: number): HatchLine {
  const catalog = listBaseSpecies()
  const hatchLine = rollHatch(catalog, () => catalogDrawOffsetForBase(baseId))
  const expected = resolveHatchLine(baseId)
  assert.ok(hatchLine)
  assert.ok(expected)
  assert.deepEqual(hatchLine, expected)
  return hatchLine
}

function stageThresholds(hatchLine: HatchLine): number[] {
  const formCount = hatchLine.pathIDs?.length ?? hatchLine.totalForms
  const thresholds: number[] = []
  for (let stageIndex = 0; stageIndex < formCount; stageIndex += 1) {
    thresholds.push(phaseThreshold(hatchLine.rarity, formCount, stageIndex))
  }
  return thresholds
}

const catalogRollCases = [
  { name: "bulbasaur rare 3-form", baseId: 1 },
  { name: "caterpie common 3-form", baseId: 10 },
  { name: "rattata common 2-form", baseId: 19 },
  { name: "eevee rare first branch", baseId: 133 },
  { name: "mewtwo legendary 1-form", baseId: 150 },
  { name: "unown common 1-form", baseId: 201 },
  { name: "wurmple first branch 3-form", baseId: 265 },
]

for (const catalogRollCase of catalogRollCases) {
  test(`catalog roll ${catalogRollCase.name}: hatch, evolve, graduate, hatch again`, async () => {
    const hatchLine = hatchLineFromCatalogRoll(catalogRollCase.baseId)
    const pathIDs = hatchLine.pathIDs
    assert.ok(pathIDs !== undefined && pathIDs.length >= 1)
    const thresholds = stageThresholds(hatchLine)
    assert.equal(thresholds.length, pathIDs.length)

    const { filePath, progressStateStore } = await storeOnDisk()
    let claimedTokens = 0

    async function refreshFromDisk(nextClaimedTokens: number) {
      const store = createJsonProgressStateStore(filePath)
      await refreshProgress({
        fetchSnapshot: async () => snapshot(nextClaimedTokens),
        progressStateStore: store,
        hatchLine,
      })
      return store
    }

    await refreshProgress({
      fetchSnapshot: async () => snapshot(0),
      progressStateStore,
      hatchLine,
    })

    claimedTokens += eggHatchThreshold
    let store = await refreshFromDisk(claimedTokens)
    let growth = (await store.load())?.growth
    assert.equal(growth?.eggUsage, 0)
    assert.equal(growth?.active?.stageIndex, 0)
    assert.equal(growth?.active?.usedAtStage, 0)
    assert.equal(growth?.active?.baseID, catalogRollCase.baseId)
    assert.deepEqual(growth?.active?.pathIDs, pathIDs)
    assert.equal(currentSpeciesID(growth!.active!), pathIDs[0])
    assert.equal(growth?.usedSinceInstall, eggHatchThreshold)

    let lifetime = eggHatchThreshold
    for (let stageIndex = 0; stageIndex < pathIDs.length - 1; stageIndex += 1) {
      const threshold = thresholds[stageIndex]
      assert.ok(threshold !== undefined)
      claimedTokens += threshold
      lifetime += threshold
      store = await refreshFromDisk(claimedTokens)
      growth = (await store.load())?.growth
      assert.equal(growth?.active?.stageIndex, stageIndex + 1)
      assert.equal(growth?.active?.usedAtStage, 0)
      assert.equal(currentSpeciesID(growth!.active!), pathIDs[stageIndex + 1])
      assert.deepEqual(growth?.active?.pathIDs, pathIDs)
      assert.equal(growth?.usedSinceInstall, lifetime)
    }

    const lastThreshold = thresholds[thresholds.length - 1]
    assert.ok(lastThreshold !== undefined)
    claimedTokens += lastThreshold
    lifetime += lastThreshold
    store = await refreshFromDisk(claimedTokens)
    growth = (await store.load())?.growth
    assert.equal(growth?.active, null)
    assert.equal(growth?.eggUsage, 0)
    assert.equal(growth?.usedSinceInstall, lifetime)

    store = await refreshFromDisk(claimedTokens)
    growth = (await store.load())?.growth
    assert.equal(growth?.active, null)
    assert.equal(growth?.eggUsage, 0)
    assert.equal(growth?.usedSinceInstall, lifetime)

    claimedTokens += eggHatchThreshold
    lifetime += eggHatchThreshold
    store = await refreshFromDisk(claimedTokens)
    growth = (await store.load())?.growth
    assert.equal(growth?.eggUsage, 0)
    assert.equal(growth?.active?.stageIndex, 0)
    assert.equal(currentSpeciesID(growth!.active!), pathIDs[0])
    assert.equal(growth?.usedSinceInstall, lifetime)
  })
}
