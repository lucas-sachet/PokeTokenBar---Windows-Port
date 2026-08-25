import assert from "node:assert/strict"
import { mkdtemp } from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import { test } from "node:test"
import { resolveHatchLine } from "@poketokenbar/pokemon-catalog"
import { createJsonProgressStateStore } from "../src/persistence/json-progress-state-store.js"
import { createProductionCompanionRefresh } from "../src/progress/create-production-companion-refresh.js"
import { refreshCompanion } from "../src/progress/refresh-companion.js"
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
  const directory = await mkdtemp(path.join(os.tmpdir(), "ptb-companion-"))
  const filePath = path.join(directory, "progress-state.json")
  return { directory, filePath, progressStateStore: createJsonProgressStateStore(filePath) }
}

test("refreshCompanion returns TokenProgress and growth without a hatch fixture", async () => {
  const { progressStateStore } = await storeOnDisk()
  const companion = await refreshCompanion({
    fetchSnapshot: async () => snapshot(100_000_000),
    progressStateStore,
    selectHatchLine: () => {
      throw new Error("must not hatch on first seed")
    },
  })
  assert.equal(companion.progress.xp, 0)
  assert.equal(companion.progress.totalTokens, 100_000_000)
  assert.equal(companion.growth.eggUsage, 0)
  assert.equal(companion.growth.active ?? null, null)
  assert.deepEqual(companion.events, [])
})

test("refreshCompanion hatches from selectHatchLine not a fixture line", async () => {
  const { progressStateStore } = await storeOnDisk()
  let rollCount = 0
  const selectHatchLine = () => {
    rollCount += 1
    return resolveHatchLine(10)
  }

  await refreshCompanion({
    fetchSnapshot: async () => snapshot(0),
    progressStateStore,
    selectHatchLine,
  })
  const companion = await refreshCompanion({
    fetchSnapshot: async () => snapshot(5_000_000),
    progressStateStore,
    selectHatchLine,
  })

  assert.equal(rollCount, 1)
  assert.equal(companion.progress.level, 1)
  assert.equal(companion.growth.active?.baseID, 10)
  assert.deepEqual(companion.growth.active?.pathIDs, [10])
  assert.deepEqual(companion.growth.active?.plannedPathIDs, [10, 11, 12])
  assert.deepEqual(companion.events, [{ kind: "hatch", speciesId: 10, shiny: false }])
})

test("production refresh uses the live hatch selector and persists under PTB_STATE_DIR", async () => {
  const { directory } = await storeOnDisk()
  const refresh = createProductionCompanionRefresh({
    environment: { ...process.env, PTB_STATE_DIR: directory },
    fetchSnapshot: async () => snapshot(0),
  })
  await refresh()
  const hatched = await createProductionCompanionRefresh({
    environment: { ...process.env, PTB_STATE_DIR: directory },
    fetchSnapshot: async () => snapshot(5_000_000),
  })()
  assert.ok(hatched.growth.active?.baseID !== undefined)
  assert.deepEqual(
    hatched.growth.active?.plannedPathIDs,
    resolveHatchLine(hatched.growth.active.baseID)?.plannedPathIDs
  )
  assert.equal(hatched.progress.level, 1)
})
