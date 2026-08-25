import assert from "node:assert/strict"
import { mkdtemp, readFile } from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import { test } from "node:test"
import { createJsonProgressStateStore } from "../src/persistence/json-progress-state-store.js"
import { refreshProgress } from "../src/progress/refresh-progress.js"
import type { UsageSnapshot } from "../src/usage/usage-provider.js"

function snapshot(totalTokens: number, periodStart: string): UsageSnapshot {
  return {
    periodStart: new Date(periodStart),
    periodEnd: new Date("2026-09-12T13:45:54.000Z"),
    inputTokens: 1,
    outputTokens: 2,
    cacheWriteTokens: 3,
    cacheReadTokens: 4,
    totalTokens,
    totalCostCents: 99,
    models: [
      {
        modelIntent: "composer-2.5",
        inputTokens: 1,
        outputTokens: 1,
        cacheWriteTokens: 1,
        cacheReadTokens: 1,
        totalTokens: 4,
        totalCostCents: 99,
      },
    ],
  }
}

const periodA = "2026-08-12T13:45:54.000Z"
const periodB = "2026-09-12T13:45:54.000Z"

async function storeOnDisk() {
  const directory = await mkdtemp(path.join(os.tmpdir(), "ptb-refresh-"))
  const filePath = path.join(directory, "progress-state.json")
  return { filePath, progressStateStore: createJsonProgressStateStore(filePath) }
}

test("first execution seeds 100M with zero delta and zero XP", async () => {
  const { progressStateStore } = await storeOnDisk()
  const progress = await refreshProgress({
    fetchSnapshot: async () => snapshot(100_000_000, periodA),
    progressStateStore,
  })
  assert.equal(progress.xp, 0)
  assert.equal(progress.level, 0)
  assert.equal(progress.totalTokens, 100_000_000)
  const document = await progressStateStore.load()
  assert.equal(document?.ledger.claimedTokensByProvider.cursor, 100_000_000)
  assert.equal(document?.growth.eggUsage, 0)
})

test("second execution credits a 10M increment to egg XP", async () => {
  const { progressStateStore } = await storeOnDisk()
  await refreshProgress({
    fetchSnapshot: async () => snapshot(100_000_000, periodA),
    progressStateStore,
  })
  const progress = await refreshProgress({
    fetchSnapshot: async () => snapshot(110_000_000, periodA),
    progressStateStore,
  })
  assert.equal(progress.xp, 10_000_000)
  const document = await progressStateStore.load()
  assert.equal(document?.ledger.claimedTokensByProvider.cursor, 110_000_000)
  assert.equal(document?.growth.eggUsage, 10_000_000)
  assert.equal(document?.growth.usedSinceInstall, 10_000_000)
})

test("reopening without usage yields zero delta and keeps XP", async () => {
  const { filePath, progressStateStore } = await storeOnDisk()
  await refreshProgress({
    fetchSnapshot: async () => snapshot(100_000_000, periodA),
    progressStateStore,
  })
  await refreshProgress({
    fetchSnapshot: async () => snapshot(110_000_000, periodA),
    progressStateStore,
  })
  const restarted = createJsonProgressStateStore(filePath)
  const progress = await refreshProgress({
    fetchSnapshot: async () => snapshot(110_000_000, periodA),
    progressStateStore: restarted,
  })
  assert.equal(progress.xp, 10_000_000)
  assert.equal((await restarted.load())?.ledger.claimedTokensByProvider.cursor, 110_000_000)
})

test("counter drop rebases the ledger without changing XP", async () => {
  const { progressStateStore } = await storeOnDisk()
  await refreshProgress({
    fetchSnapshot: async () => snapshot(100_000_000, periodA),
    progressStateStore,
  })
  await refreshProgress({
    fetchSnapshot: async () => snapshot(110_000_000, periodA),
    progressStateStore,
  })
  const progress = await refreshProgress({
    fetchSnapshot: async () => snapshot(90_000_000, periodA),
    progressStateStore,
  })
  assert.equal(progress.xp, 10_000_000)
  assert.equal((await progressStateStore.load())?.ledger.claimedTokensByProvider.cursor, 90_000_000)
})

test("new billing period credits the observed total as delta", async () => {
  const { progressStateStore } = await storeOnDisk()
  await refreshProgress({
    fetchSnapshot: async () => snapshot(110_000_000, periodA),
    progressStateStore,
  })
  await refreshProgress({
    fetchSnapshot: async () => snapshot(110_000_000, periodA),
    progressStateStore,
  })
  const progress = await refreshProgress({
    fetchSnapshot: async () => snapshot(20_000_000, periodB),
    progressStateStore,
  })
  assert.equal(progress.xp, 20_000_000)
  const document = await progressStateStore.load()
  assert.equal(document?.ledger.periodKey, periodB)
  assert.equal(document?.ledger.claimedTokensByProvider.cursor, 20_000_000)
  assert.equal(document?.growth.eggUsage, 20_000_000)
})

test("refresh does not persist Cursor snapshot fields or secrets", async () => {
  const { filePath, progressStateStore } = await storeOnDisk()
  await refreshProgress({
    fetchSnapshot: async () => snapshot(100_000_000, periodA),
    progressStateStore,
  })
  const raw = await readFile(filePath, "utf8")
  for (const token of [
    "accessToken",
    "Bearer",
    "Authorization",
    "composer-2.5",
    "totalCostCents",
    "cacheWriteTokens",
    "models",
  ]) {
    assert.equal(raw.includes(token), false, `file must not contain ${token}`)
  }
})

const commonThreeForms = { rarity: "common" as const, totalForms: 3 }

test("hatchLine null does not hatch when eggUsage reaches 5M", async () => {
  const { progressStateStore } = await storeOnDisk()
  await refreshProgress({
    fetchSnapshot: async () => snapshot(0, periodA),
    progressStateStore,
    hatchLine: null,
  })
  const progress = await refreshProgress({
    fetchSnapshot: async () => snapshot(5_000_000, periodA),
    progressStateStore,
    hatchLine: null,
  })
  assert.equal(progress.level, 0)
  assert.equal(progress.xp, 5_000_000)
  const document = await progressStateStore.load()
  assert.equal(document?.growth.active, null)
  assert.equal(document?.growth.eggUsage, 5_000_000)
})

test("hatchLine fixture hatches at 5M and persists MonState", async () => {
  const { filePath, progressStateStore } = await storeOnDisk()
  await refreshProgress({
    fetchSnapshot: async () => snapshot(0, periodA),
    progressStateStore,
    hatchLine: commonThreeForms,
  })
  const progress = await refreshProgress({
    fetchSnapshot: async () => snapshot(5_000_000, periodA),
    progressStateStore,
    hatchLine: commonThreeForms,
  })
  assert.equal(progress.level, 1)
  assert.equal(progress.xp, 0)
  const document = await progressStateStore.load()
  assert.equal(document?.growth.eggUsage, 0)
  assert.deepEqual(document?.growth.active, {
    rarity: "common",
    totalForms: 3,
    stageIndex: 0,
    usedAtStage: 0,
  })
  const restarted = createJsonProgressStateStore(filePath)
  assert.deepEqual((await restarted.load())?.growth.active, document?.growth.active)
})

test("hatch overflow persist usedAtStage and can evolve", async () => {
  const { progressStateStore } = await storeOnDisk()
  await refreshProgress({
    fetchSnapshot: async () => snapshot(0, periodA),
    progressStateStore,
    hatchLine: commonThreeForms,
  })
  const progress = await refreshProgress({
    fetchSnapshot: async () => snapshot(5_000_000 + 125_000_000 + 40, periodA),
    progressStateStore,
    hatchLine: commonThreeForms,
  })
  assert.equal(progress.level, 2)
  assert.equal(progress.xp, 40)
  const document = await progressStateStore.load()
  assert.equal(document?.growth.active?.stageIndex, 1)
  assert.equal(document?.growth.active?.usedAtStage, 40)
})

test("graduation persists a new egg and keeps usedSinceInstall", async () => {
  const { progressStateStore } = await storeOnDisk()
  await refreshProgress({
    fetchSnapshot: async () => snapshot(0, periodA),
    progressStateStore,
    hatchLine: commonThreeForms,
  })
  const lineTotal = 125_000_000 + 250_000_000 + 375_000_000
  const progress = await refreshProgress({
    fetchSnapshot: async () => snapshot(5_000_000 + lineTotal, periodA),
    progressStateStore,
    hatchLine: commonThreeForms,
  })
  assert.equal(progress.level, 0)
  assert.equal(progress.xp, 0)
  const document = await progressStateStore.load()
  assert.equal(document?.growth.active, null)
  assert.equal(document?.growth.eggUsage, 0)
  assert.equal(document?.growth.usedSinceInstall, 5_000_000 + lineTotal)
})

