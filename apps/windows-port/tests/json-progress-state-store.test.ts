import assert from "node:assert/strict"
import { mkdtemp, readFile, readdir, writeFile } from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import { test } from "node:test"
import { emptyClaimedUsageLedger, emptyCompanionGrowthState } from "@poketokenbar/token-progress"
import { createJsonProgressStateStore } from "../src/persistence/json-progress-state-store.js"
import { createUsageLedgerStore } from "../src/persistence/create-usage-ledger-store.js"
import { resolveProgressStateFilePath } from "../src/persistence/windows-progress-state-path.js"
import type { ProgressState } from "../src/persistence/progress-state.js"

async function tempStateFile(): Promise<string> {
  const directory = await mkdtemp(path.join(os.tmpdir(), "ptb-progress-"))
  return path.join(directory, "progress-state.json")
}

function sampleState(): ProgressState {
  return {
    ledger: {
      installBaselineSet: true,
      periodKey: "2026-08-12T13:45:54.000Z",
      claimedTokensByProvider: { cursor: 110_000_000 },
    },
    growth: {
      usedSinceInstall: 10_000_000,
      eggUsage: 10_000_000,
      active: null,
    },
  }
}

test("missing progress-state file loads as null", async () => {
  const filePath = await tempStateFile()
  const store = createJsonProgressStateStore(filePath)
  assert.equal(await store.load(), null)
})

test("valid progress-state file round-trips ledger and growth", async () => {
  const filePath = await tempStateFile()
  const store = createJsonProgressStateStore(filePath)
  const state = sampleState()
  await store.save(state)
  assert.deepEqual(await store.load(), state)
})

test("save does not mutate the received progress state", async () => {
  const filePath = await tempStateFile()
  const store = createJsonProgressStateStore(filePath)
  const state = sampleState()
  await store.save(state)
  state.ledger.claimedTokensByProvider.cursor = 1
  state.growth.eggUsage = 1
  assert.equal((await store.load())?.growth.eggUsage, 10_000_000)
})

test("corrupt JSON is quarantined and loads as null", async () => {
  const filePath = await tempStateFile()
  await writeFile(filePath, "{not-json", "utf8")
  const store = createJsonProgressStateStore(filePath)
  assert.equal(await store.load(), null)
  const quarantine = await readFile(`${filePath}.corrupt`, "utf8")
  assert.equal(quarantine, "{not-json")
  await assert.rejects(() => readFile(filePath, "utf8"))
})

test("invalid schema is treated as corrupt", async () => {
  const filePath = await tempStateFile()
  await writeFile(filePath, JSON.stringify({ ledger: { installBaselineSet: true } }), "utf8")
  const store = createJsonProgressStateStore(filePath)
  assert.equal(await store.load(), null)
})

test("atomic save replaces previous contents", async () => {
  const filePath = await tempStateFile()
  const store = createJsonProgressStateStore(filePath)
  await store.save(sampleState())
  const next: ProgressState = {
    ledger: {
      installBaselineSet: true,
      periodKey: "2026-09-12T13:45:54.000Z",
      claimedTokensByProvider: { cursor: 20_000_000 },
    },
    growth: { usedSinceInstall: 30_000_000, eggUsage: 30_000_000, active: null },
  }
  await store.save(next)
  assert.deepEqual(await store.load(), next)
  const leftovers = (await readdir(path.dirname(filePath))).filter((name) => name.endsWith(".tmp"))
  assert.deepEqual(leftovers, [])
})

test("new store instance reads the same file like a process restart", async () => {
  const filePath = await tempStateFile()
  await createJsonProgressStateStore(filePath).save(sampleState())
  const restarted = createJsonProgressStateStore(filePath)
  assert.deepEqual(await restarted.load(), sampleState())
})

test("two consecutive loads return the same document", async () => {
  const filePath = await tempStateFile()
  const store = createJsonProgressStateStore(filePath)
  await store.save(sampleState())
  assert.deepEqual(await store.load(), await store.load())
})

test("persisted JSON contains only ledger and growth fields", async () => {
  const filePath = await tempStateFile()
  await createJsonProgressStateStore(filePath).save(sampleState())
  const raw = await readFile(filePath, "utf8")
  const parsed = JSON.parse(raw) as Record<string, unknown>
  assert.deepEqual(Object.keys(parsed).sort(), ["growth", "ledger"])
  const forbidden = [
    "accessToken",
    "Bearer",
    "Authorization",
    "cursorAuth",
    "GetAggregatedUsageEvents",
    "state.vscdb",
    "periodStart",
    "models",
    "totalCostCents",
  ]
  for (const token of forbidden) {
    assert.equal(raw.includes(token), false, `persisted file must not contain ${token}`)
  }
})

test("UsageLedgerStore loads and saves ledger without wiping growth", async () => {
  const filePath = await tempStateFile()
  const progressStore = createJsonProgressStateStore(filePath)
  await progressStore.save(sampleState())
  const ledgerStore = createUsageLedgerStore(progressStore)
  const ledger = await ledgerStore.load()
  assert.equal(ledger?.claimedTokensByProvider.cursor, 110_000_000)
  const nextLedger = emptyClaimedUsageLedger()
  nextLedger.installBaselineSet = true
  nextLedger.periodKey = "2026-08-12T13:45:54.000Z"
  nextLedger.claimedTokensByProvider.cursor = 90_000_000
  await ledgerStore.save(nextLedger)
  const document = await progressStore.load()
  assert.equal(document?.ledger.claimedTokensByProvider.cursor, 90_000_000)
  assert.equal(document?.growth.eggUsage, 10_000_000)
  assert.equal(nextLedger.claimedTokensByProvider.cursor, 90_000_000)
})

test("UsageLedgerStore load is null when the file is missing", async () => {
  const ledgerStore = createUsageLedgerStore(createJsonProgressStateStore(await tempStateFile()))
  assert.equal(await ledgerStore.load(), null)
  assert.deepEqual(emptyCompanionGrowthState(), { usedSinceInstall: 0, eggUsage: 0 })
})

test("PTB_STATE_DIR overrides APPDATA for the progress-state path", () => {
  const filePath = resolveProgressStateFilePath({
    PTB_STATE_DIR: "D:\\tmp\\ptb-state",
    APPDATA: "C:\\Users\\nobody\\AppData\\Roaming",
  })
  assert.equal(filePath, path.join("D:\\tmp\\ptb-state", "progress-state.json"))
})

test("production path uses APPDATA PokeTokenBar when PTB_STATE_DIR is absent", () => {
  const filePath = resolveProgressStateFilePath({
    APPDATA: "C:\\Users\\nobody\\AppData\\Roaming",
  })
  assert.equal(
    filePath,
    path.join("C:\\Users\\nobody\\AppData\\Roaming", "PokeTokenBar", "progress-state.json")
  )
})

test("legacy growth without active loads as an egg and keeps the ledger", async () => {
  const filePath = await tempStateFile()
  await writeFile(
    filePath,
    JSON.stringify({
      ledger: {
        installBaselineSet: true,
        periodKey: "2026-08-12T13:45:54.000Z",
        claimedTokensByProvider: { cursor: 110_000_000 },
      },
      growth: { usedSinceInstall: 10_000_000, eggUsage: 10_000_000 },
    }),
    "utf8"
  )
  const loaded = await createJsonProgressStateStore(filePath).load()
  assert.equal(loaded?.ledger.claimedTokensByProvider.cursor, 110_000_000)
  assert.equal(loaded?.growth.eggUsage, 10_000_000)
  assert.equal(loaded?.growth.active, null)
})

test("active companion round-trips in the same document", async () => {
  const filePath = await tempStateFile()
  const store = createJsonProgressStateStore(filePath)
  const state: ProgressState = {
    ledger: {
      installBaselineSet: true,
      periodKey: "2026-08-12T13:45:54.000Z",
      claimedTokensByProvider: { cursor: 20_000_000 },
    },
    growth: {
      usedSinceInstall: 20_000_000,
      eggUsage: 0,
      active: { rarity: "common", totalForms: 3, stageIndex: 1, usedAtStage: 40_000_000 },
    },
  }
  await store.save(state)
  assert.deepEqual(await store.load(), state)
  const restarted = createJsonProgressStateStore(filePath)
  assert.deepEqual(await restarted.load(), state)
})

test("active companion with a species path round-trips", async () => {
  const filePath = await tempStateFile()
  const store = createJsonProgressStateStore(filePath)
  const state: ProgressState = {
    ledger: {
      installBaselineSet: true,
      periodKey: "2026-08-12T13:45:54.000Z",
      claimedTokensByProvider: { cursor: 20_000_000 },
    },
    growth: {
      usedSinceInstall: 20_000_000,
      eggUsage: 0,
      active: {
        rarity: "rare",
        totalForms: 3,
        stageIndex: 1,
        usedAtStage: 1,
        baseID: 1,
        pathIDs: [1, 2],
        plannedPathIDs: [1, 2, 3],
        shiny: true,
        nature: "jolly",
      },
    },
  }
  await store.save(state)
  assert.deepEqual(await store.load(), state)
})

test("invalid active becomes an egg without discarding the ledger", async () => {
  const filePath = await tempStateFile()
  await writeFile(
    filePath,
    JSON.stringify({
      ledger: {
        installBaselineSet: true,
        periodKey: "2026-08-12T13:45:54.000Z",
        claimedTokensByProvider: { cursor: 42 },
      },
      growth: {
        usedSinceInstall: 7,
        eggUsage: 7,
        active: { rarity: "mythical", totalForms: 3, stageIndex: 0, usedAtStage: 1 },
      },
    }),
    "utf8"
  )
  const loaded = await createJsonProgressStateStore(filePath).load()
  assert.equal(loaded?.ledger.claimedTokensByProvider.cursor, 42)
  assert.equal(loaded?.growth.active, null)
  assert.equal(loaded?.growth.eggUsage, 7)
})

test("UsageLedgerStore save keeps a persisted companion", async () => {
  const filePath = await tempStateFile()
  const progressStore = createJsonProgressStateStore(filePath)
  await progressStore.save({
    ledger: {
      installBaselineSet: true,
      periodKey: "2026-08-12T13:45:54.000Z",
      claimedTokensByProvider: { cursor: 10 },
    },
    growth: {
      usedSinceInstall: 10,
      eggUsage: 0,
      active: { rarity: "rare", totalForms: 1, stageIndex: 0, usedAtStage: 4 },
    },
  })
  const ledgerStore = createUsageLedgerStore(progressStore)
  await ledgerStore.save({
    installBaselineSet: true,
    periodKey: "2026-08-12T13:45:54.000Z",
    claimedTokensByProvider: { cursor: 11 },
  })
  const document = await progressStore.load()
  assert.equal(document?.ledger.claimedTokensByProvider.cursor, 11)
  assert.equal(document?.growth.active?.rarity, "rare")
  assert.equal(document?.growth.active?.usedAtStage, 4)
})

