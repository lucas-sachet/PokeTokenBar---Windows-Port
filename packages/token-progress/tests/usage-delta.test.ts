import assert from "node:assert/strict"
import { test } from "node:test"
import { computeUsageDelta, emptyClaimedUsageLedger } from "../src/usage-delta.js"
import type { ClaimedUsageLedger } from "../src/types.js"

const cursor = "cursor"
const periodA = "2026-08-12T13:45:54.000Z"
const periodB = "2026-09-12T13:45:54.000Z"

function seeded(tokens: number, periodKey = periodA): ClaimedUsageLedger {
  return {
    installBaselineSet: true,
    periodKey,
    claimedTokensByProvider: { [cursor]: tokens },
  }
}

test("first observation seeds the ledger with zero delta", () => {
  const empty = emptyClaimedUsageLedger()
  const result = computeUsageDelta({ providerId: cursor, periodKey: periodA, tokens: 10_000 }, empty)
  assert.equal(result.delta, 0)
  assert.equal(result.nextLedger.installBaselineSet, true)
  assert.equal(result.nextLedger.periodKey, periodA)
  assert.equal(result.nextLedger.claimedTokensByProvider[cursor], 10_000)
  assert.equal(empty.installBaselineSet, false)
  assert.deepEqual(empty.claimedTokensByProvider, {})
})

test("same period increment yields a positive delta", () => {
  const ledger = seeded(10)
  const result = computeUsageDelta({ providerId: cursor, periodKey: periodA, tokens: 25 }, ledger)
  assert.equal(result.delta, 15)
  assert.equal(result.nextLedger.claimedTokensByProvider[cursor], 25)
  assert.equal(ledger.claimedTokensByProvider[cursor], 10)
})

test("counter drop rebases with zero delta", () => {
  const ledger = seeded(100)
  const result = computeUsageDelta({ providerId: cursor, periodKey: periodA, tokens: 40 }, ledger)
  assert.equal(result.delta, 0)
  assert.equal(result.nextLedger.claimedTokensByProvider[cursor], 40)
  assert.equal(ledger.claimedTokensByProvider[cursor], 100)
})

test("new provider is seeded with zero delta", () => {
  const ledger = seeded(50)
  const result = computeUsageDelta({ providerId: "codex", periodKey: periodA, tokens: 9 }, ledger)
  assert.equal(result.delta, 0)
  assert.equal(result.nextLedger.claimedTokensByProvider.codex, 9)
  assert.equal(result.nextLedger.claimedTokensByProvider[cursor], 50)
  assert.equal(ledger.claimedTokensByProvider.codex, undefined)
})

test("new billing period credits the observed total as delta", () => {
  const ledger = seeded(1_000, periodA)
  const result = computeUsageDelta({ providerId: cursor, periodKey: periodB, tokens: 77 }, ledger)
  assert.equal(result.delta, 77)
  assert.equal(result.nextLedger.periodKey, periodB)
  assert.equal(result.nextLedger.claimedTokensByProvider[cursor], 77)
  assert.equal(ledger.periodKey, periodA)
})

test("new period resets other known providers to zero like Swift date change", () => {
  const ledger: ClaimedUsageLedger = {
    installBaselineSet: true,
    periodKey: periodA,
    claimedTokensByProvider: { cursor: 10, claude_code: 20 },
  }
  const result = computeUsageDelta({ providerId: cursor, periodKey: periodB, tokens: 5 }, ledger)
  assert.equal(result.delta, 5)
  assert.equal(result.nextLedger.claimedTokensByProvider.claude_code, 0)
  assert.equal(result.nextLedger.claimedTokensByProvider.cursor, 5)
})

test("delta is never negative even when tokens go backwards", () => {
  const ledger = seeded(80)
  const dropped = computeUsageDelta({ providerId: cursor, periodKey: periodA, tokens: 3 }, ledger)
  const equal = computeUsageDelta({ providerId: cursor, periodKey: periodA, tokens: 80 }, ledger)
  assert.ok(dropped.delta >= 0)
  assert.ok(equal.delta >= 0)
  assert.equal(dropped.delta, 0)
  assert.equal(equal.delta, 0)
})

test("input ledger is not mutated", () => {
  const ledger = seeded(12)
  const frozen = structuredClone(ledger)
  computeUsageDelta({ providerId: cursor, periodKey: periodA, tokens: 40 }, ledger)
  computeUsageDelta({ providerId: cursor, periodKey: periodB, tokens: 1 }, ledger)
  assert.deepEqual(ledger, frozen)
})

test("computeUsageDelta is deterministic", () => {
  const ledger = seeded(4)
  const observation = { providerId: cursor, periodKey: periodA, tokens: 9 }
  assert.deepEqual(computeUsageDelta(observation, ledger), computeUsageDelta(observation, ledger))
})

test("negative observed tokens never produce a negative delta", () => {
  const ledger = seeded(10)
  const result = computeUsageDelta({ providerId: cursor, periodKey: periodA, tokens: -5 }, ledger)
  assert.equal(result.delta, 0)
  assert.ok(result.delta >= 0)
})
