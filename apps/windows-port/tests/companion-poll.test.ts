import assert from "node:assert/strict"
import { mkdtemp } from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import { test } from "node:test"
import { createJsonProgressStateStore } from "../src/persistence/json-progress-state-store.js"
import { refreshCompanion } from "../src/progress/refresh-companion.js"
import type { CompanionSnapshot } from "../src/progress/refresh-companion.js"
import type { UsageSnapshot } from "../src/usage/usage-provider.js"
import {
  companionPollIntervalMs,
  startCompanionPoll,
} from "../src/ui/start-companion-poll.js"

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

test("poll schedules the next refresh after five minutes", () => {
  const scheduledIntervals: number[] = []
  startCompanionPoll({
    refresh: async () => {
      throw new Error("must not refresh until the interval fires")
    },
    onSnapshot: () => {
      throw new Error("must not present until the interval fires")
    },
    schedule: (_tick, intervalMs) => {
      scheduledIntervals.push(intervalMs)
      return () => undefined
    },
  })
  assert.deepEqual(scheduledIntervals, [companionPollIntervalMs])
  assert.equal(companionPollIntervalMs, 300_000)
})

test("poll skips a tick while a refresh is in flight", async () => {
  let refreshCount = 0
  let finishRefresh: (() => void) | undefined
  let tick: (() => Promise<void>) | undefined

  startCompanionPoll({
    refresh: async () => {
      refreshCount += 1
      await new Promise<void>((resolve) => {
        finishRefresh = resolve
      })
      return {
        progress: {
          totalTokens: 0,
          xp: 0,
          level: 0,
          currentLevelXp: 0,
          nextLevelXp: 5_000_000,
          progressPercent: 0,
          tokensToNext: 5_000_000,
        },
        growth: { usedSinceInstall: 0, eggUsage: 0 },
      }
    },
    onSnapshot: () => undefined,
    schedule: (scheduledTick) => {
      tick = scheduledTick
      return () => undefined
    },
  })

  const first = tick?.()
  const second = tick?.()
  finishRefresh?.()
  await first
  await second
  assert.equal(refreshCount, 1)
})

test("poll reports refresh failures without dropping later ticks", async () => {
  const errors: unknown[] = []
  let tick: (() => Promise<void>) | undefined
  startCompanionPoll({
    refresh: async () => {
      throw new Error("getaddrinfo ENOTFOUND")
    },
    onSnapshot: () => {
      throw new Error("must not present a failed refresh")
    },
    onError: (error) => {
      errors.push(error)
    },
    schedule: (scheduledTick) => {
      tick = scheduledTick
      return () => undefined
    },
  })
  await tick?.()
  await tick?.()
  assert.equal(errors.length, 2)
})

test("polling refreshCompanion does not double XP when usage is unchanged", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "ptb-poll-"))
  const progressStateStore = createJsonProgressStateStore(path.join(directory, "progress-state.json"))
  const refresh = () =>
    refreshCompanion({
      fetchSnapshot: async () => snapshot(102_000_000),
      progressStateStore,
    })

  await refreshCompanion({
    fetchSnapshot: async () => snapshot(100_000_000),
    progressStateStore,
  })
  const afterIncrement = await refresh()
  assert.equal(afterIncrement.progress.xp, 2_000_000)

  const presented: CompanionSnapshot[] = []
  let tick: (() => Promise<void>) | undefined
  startCompanionPoll({
    refresh,
    onSnapshot: (next) => {
      presented.push(next)
    },
    schedule: (scheduledTick) => {
      tick = scheduledTick
      return () => undefined
    },
  })

  await tick?.()
  await tick?.()
  assert.equal(presented.length, 2)
  assert.equal(presented[0]?.progress.xp, 2_000_000)
  assert.equal(presented[1]?.progress.xp, 2_000_000)
  assert.deepEqual(presented[0]?.events, [])
  assert.deepEqual(presented[1]?.events, [])
})
