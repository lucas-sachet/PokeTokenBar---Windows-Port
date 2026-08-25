import assert from "node:assert/strict"
import { test } from "node:test"
import { mapAggregatedUsageToSnapshot } from "../src/domain/map-aggregated-usage.js"
import type { AggregatedUsageEventsResponse } from "../src/domain/types.js"

const periodStart = new Date("2026-08-12T13:45:54.000Z")
const periodEnd = new Date("2026-09-12T13:45:54.000Z")

test("totalTokens uses response totals and ignores aggregation sums", () => {
  const response: AggregatedUsageEventsResponse = {
    totalInputTokens: 10,
    totalOutputTokens: 20,
    totalCacheWriteTokens: 30,
    totalCacheReadTokens: 40,
    totalCostCents: 12.5,
    aggregations: [
      {
        modelIntent: "a",
        inputTokens: 1000,
        outputTokens: 1000,
        cacheWriteTokens: 1000,
        cacheReadTokens: 1000,
        totalCents: 99,
      },
    ],
  }

  const snapshot = mapAggregatedUsageToSnapshot(response, periodStart, periodEnd)
  assert.equal(snapshot.totalTokens, 100)
  assert.equal(snapshot.inputTokens, 10)
  assert.equal(snapshot.outputTokens, 20)
  assert.equal(snapshot.cacheWriteTokens, 30)
  assert.equal(snapshot.cacheReadTokens, 40)
  assert.equal(snapshot.totalCostCents, 12.5)
  assert.equal(snapshot.models[0]?.totalTokens, 4000)
})

test("repeated model_intent rows are merged for the breakdown only", () => {
  const response: AggregatedUsageEventsResponse = {
    totalInputTokens: 5,
    totalOutputTokens: 5,
    totalCacheWriteTokens: 5,
    totalCacheReadTokens: 5,
    totalCostCents: 3,
    aggregations: [
      {
        modelIntent: "auto-smart",
        inputTokens: 1,
        outputTokens: 2,
        cacheWriteTokens: 3,
        cacheReadTokens: 4,
        totalCents: 1.5,
      },
      {
        modelIntent: "composer-2.5",
        inputTokens: 10,
        outputTokens: 0,
        cacheWriteTokens: 0,
        cacheReadTokens: 0,
        totalCents: 0.2,
      },
      {
        modelIntent: "auto-smart",
        inputTokens: 9,
        outputTokens: 8,
        cacheWriteTokens: 7,
        cacheReadTokens: 6,
        totalCents: 2.5,
      },
    ],
  }

  const snapshot = mapAggregatedUsageToSnapshot(response, periodStart, periodEnd)
  assert.equal(snapshot.totalTokens, 20)
  assert.equal(snapshot.models.length, 2)
  assert.deepEqual(snapshot.models[0], {
    modelIntent: "auto-smart",
    inputTokens: 10,
    outputTokens: 10,
    cacheWriteTokens: 10,
    cacheReadTokens: 10,
    totalTokens: 40,
    totalCostCents: 4,
  })
  assert.equal(snapshot.models[1]?.modelIntent, "composer-2.5")
})

test("empty response maps to zero totals and no models", () => {
  const response: AggregatedUsageEventsResponse = {
    totalInputTokens: 0,
    totalOutputTokens: 0,
    totalCacheWriteTokens: 0,
    totalCacheReadTokens: 0,
    totalCostCents: 0,
    aggregations: [],
  }

  const snapshot = mapAggregatedUsageToSnapshot(response, periodStart, periodEnd)
  assert.equal(snapshot.totalTokens, 0)
  assert.deepEqual(snapshot.models, [])
  assert.equal(snapshot.periodStart.toISOString(), periodStart.toISOString())
  assert.equal(snapshot.periodEnd.toISOString(), periodEnd.toISOString())
})
