import assert from "node:assert/strict"
import { mkdtemp } from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import { test } from "node:test"
import { resolveHatchLine } from "@poketokenbar/pokemon-catalog"
import { currentSpeciesID } from "@poketokenbar/token-progress"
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
  const directory = await mkdtemp(path.join(os.tmpdir(), "ptb-live-hatch-"))
  const filePath = path.join(directory, "progress-state.json")
  return { filePath, progressStateStore: createJsonProgressStateStore(filePath) }
}

test("selectHatchLine is not rolled until the egg can hatch", async () => {
  const { progressStateStore } = await storeOnDisk()
  let rollCount = 0
  const selectHatchLine = () => {
    rollCount += 1
    return selectLiveHatchLine()
  }

  await refreshProgress({
    fetchSnapshot: async () => snapshot(0),
    progressStateStore,
    selectHatchLine,
  })
  await refreshProgress({
    fetchSnapshot: async () => snapshot(4_999_999),
    progressStateStore,
    selectHatchLine,
  })
  assert.equal(rollCount, 0)
  assert.equal((await progressStateStore.load())?.growth.active, null)
})

test("hatchLine null wins over selectHatchLine", async () => {
  const { progressStateStore } = await storeOnDisk()
  let rollCount = 0
  await refreshProgress({
    fetchSnapshot: async () => snapshot(0),
    progressStateStore,
    hatchLine: null,
    selectHatchLine: () => {
      rollCount += 1
      return selectLiveHatchLine()
    },
  })
  await refreshProgress({
    fetchSnapshot: async () => snapshot(5_000_000),
    progressStateStore,
    hatchLine: null,
    selectHatchLine: () => {
      rollCount += 1
      return selectLiveHatchLine()
    },
  })
  assert.equal(rollCount, 0)
  assert.equal((await progressStateStore.load())?.growth.active, null)
})

test("live catalog RNG hatches a real species and survives restart", async () => {
  const { filePath, progressStateStore } = await storeOnDisk()
  await refreshProgress({
    fetchSnapshot: async () => snapshot(0),
    progressStateStore,
    selectHatchLine: selectLiveHatchLine,
  })
  const progress = await refreshProgress({
    fetchSnapshot: async () => snapshot(5_000_000),
    progressStateStore,
    selectHatchLine: selectLiveHatchLine,
  })
  assert.equal(progress.level, 1)
  assert.equal(progress.xp, 0)

  const document = await progressStateStore.load()
  const active = document?.growth.active
  assert.ok(active)
  assert.ok(active.baseID !== undefined)
  const expectedLine = resolveHatchLine(active.baseID)
  assert.deepEqual(active.plannedPathIDs, expectedLine?.plannedPathIDs)
  assert.deepEqual(active.pathIDs, [active.baseID])
  assert.equal(active.rarity, expectedLine?.rarity)
  assert.equal(typeof active.shiny, "boolean")
  assert.ok(active.nature !== undefined)
  assert.equal(currentSpeciesID(active), active.pathIDs?.[0])
  assert.equal(document?.growth.eggUsage, 0)

  const restarted = createJsonProgressStateStore(filePath)
  assert.deepEqual((await restarted.load())?.growth.active, active)
})
