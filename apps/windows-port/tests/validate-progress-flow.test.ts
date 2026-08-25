import assert from "node:assert/strict"
import { mkdtemp } from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import { test } from "node:test"
import { createJsonProgressStateStore } from "../src/persistence/json-progress-state-store.js"
import { runProgressValidationRound } from "../src/progress/run-progress-validation-round.js"
import { validationHatchLine } from "../src/progress/validation-hatch-line.js"
import type { UsageSnapshot } from "../src/usage/usage-provider.js"

function snapshot(totalTokens: number): UsageSnapshot {
  return {
    periodStart: new Date("2026-08-12T13:45:54.000Z"),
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
  const directory = await mkdtemp(path.join(os.tmpdir(), "ptb-validate-"))
  const filePath = path.join(directory, "progress-state.json")
  return { filePath, progressStateStore: createJsonProgressStateStore(filePath) }
}

test("validation hatch line is the common 3-form fixture", () => {
  assert.deepEqual(validationHatchLine, { rarity: "common", totalForms: 3 })
})

test("real-flow validation: seed 110M, restart, no duplicate, then hatch and evolve", async () => {
  const { filePath, progressStateStore } = await storeOnDisk()

  const seeded = await runProgressValidationRound(snapshot(110_000_000), progressStateStore)
  assert.equal(seeded.lifetimeDelta, 0)
  assert.equal(seeded.after?.ledger.claimedTokensByProvider.cursor, 110_000_000)
  assert.equal(seeded.after?.growth.eggUsage, 0)
  assert.equal(seeded.after?.growth.active, null)

  const restarted = createJsonProgressStateStore(filePath)
  const recovered = await restarted.load()
  assert.deepEqual(recovered?.growth, seeded.after?.growth)
  assert.deepEqual(recovered?.ledger, seeded.after?.ledger)

  const sameSnapshot = await runProgressValidationRound(snapshot(110_000_000), restarted)
  assert.equal(sameSnapshot.lifetimeDelta, 0)
  assert.deepEqual(sameSnapshot.after?.growth, recovered?.growth)
  assert.equal(sameSnapshot.progress.xp, 0)

  const hatched = await runProgressValidationRound(snapshot(115_000_000), restarted)
  assert.equal(hatched.lifetimeDelta, 5_000_000)
  assert.equal(hatched.after?.growth.eggUsage, 0)
  assert.deepEqual(hatched.after?.growth.active, {
    rarity: "common",
    totalForms: 3,
    stageIndex: 0,
    usedAtStage: 0,
  })
  assert.equal(hatched.progress.level, 1)

  const afterHatchRestart = createJsonProgressStateStore(filePath)
  assert.deepEqual((await afterHatchRestart.load())?.growth.active, hatched.after?.growth.active)

  const unchanged = await runProgressValidationRound(snapshot(115_000_000), afterHatchRestart)
  assert.equal(unchanged.lifetimeDelta, 0)
  assert.deepEqual(unchanged.after?.growth.active, hatched.after?.growth.active)

  const evolved = await runProgressValidationRound(snapshot(115_000_000 + 125_000_000), afterHatchRestart)
  assert.equal(evolved.lifetimeDelta, 125_000_000)
  assert.equal(evolved.after?.growth.active?.stageIndex, 1)
  assert.equal(evolved.after?.growth.active?.usedAtStage, 0)
  assert.equal(evolved.progress.level, 2)
})
