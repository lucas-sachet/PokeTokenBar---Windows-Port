import assert from "node:assert/strict"
import { test } from "node:test"
import { CursorUsageService } from "../src/usage/cursor-usage-service.js"
import { fetchCursorUsageSnapshot } from "../src/fetch-cursor-usage-snapshot.js"
import type { UsageProvider, UsageSnapshot } from "../src/usage/usage-provider.js"

const sampleSnapshot: UsageSnapshot = {
  periodStart: new Date("2026-08-12T13:45:54.000Z"),
  periodEnd: new Date("2026-09-12T13:45:54.000Z"),
  inputTokens: 10,
  outputTokens: 20,
  cacheWriteTokens: 30,
  cacheReadTokens: 40,
  totalTokens: 100,
  totalCostCents: 1.5,
  models: [
    {
      modelIntent: "composer-2.5",
      inputTokens: 4,
      outputTokens: 5,
      cacheWriteTokens: 6,
      cacheReadTokens: 7,
      totalTokens: 22,
      totalCostCents: 0.4,
    },
  ],
}

test("CursorUsageService returns the UsageSnapshot from its provider", async () => {
  const usageProvider: UsageProvider = {
    fetchSnapshot: async () => sampleSnapshot,
  }
  const service = new CursorUsageService(usageProvider)
  const usage = await service.fetchSnapshot()
  assert.equal(usage.totalTokens, 100)
  assert.equal(usage.models[0]?.modelIntent, "composer-2.5")
  assert.equal(usage.inputTokens, 10)
})

test("fetchCursorUsageSnapshot uses an injected provider and does not call Cursor", async () => {
  let called = 0
  const usage = await fetchCursorUsageSnapshot({
    fetchSnapshot: async () => {
      called += 1
      return sampleSnapshot
    },
  })
  assert.equal(called, 1)
  assert.equal(usage.totalCostCents, 1.5)
  assert.equal(usage.periodStart.toISOString(), sampleSnapshot.periodStart.toISOString())
})

test("CursorUsageService surfaces provider failures without wrapping RPC internals", async () => {
  const usageProvider: UsageProvider = {
    fetchSnapshot: async () => {
      throw new Error("provider unavailable")
    },
  }
  const service = new CursorUsageService(usageProvider)
  await assert.rejects(() => service.fetchSnapshot(), { message: "provider unavailable" })
})
