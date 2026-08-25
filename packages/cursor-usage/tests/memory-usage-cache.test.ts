import assert from "node:assert/strict"
import { test } from "node:test"
import { MemoryUsageCache, usageCacheKey } from "../src/cache/memory-usage-cache.js"
import type { UsageSnapshot } from "../src/domain/types.js"

const snapshot: UsageSnapshot = {
  periodStart: new Date("2026-08-01T00:00:00.000Z"),
  periodEnd: new Date("2026-09-01T00:00:00.000Z"),
  inputTokens: 1,
  outputTokens: 1,
  cacheWriteTokens: 1,
  cacheReadTokens: 1,
  totalTokens: 4,
  totalCostCents: 0,
  models: [],
}

test("memory cache expires after five minutes", () => {
  const cache = new MemoryUsageCache(300_000)
  const key = usageCacheKey(1, 2)
  cache.set(key, snapshot, 0)
  assert.equal(cache.get(key, 299_999)?.totalTokens, 4)
  assert.equal(cache.get(key, 300_000), undefined)
})
