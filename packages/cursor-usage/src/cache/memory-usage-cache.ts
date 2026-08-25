import type { UsageSnapshot } from "../domain/types.js"

export interface CacheEntry {
  snapshot: UsageSnapshot
  fetchedAtMs: number
}

export function usageCacheKey(teamId: number, userId: number): string {
  return `${teamId}:${userId}`
}

export class MemoryUsageCache {
  private readonly entries = new Map<string, CacheEntry>()

  constructor(private readonly timeToLiveMs = 300_000) {}

  get(key: string, nowMs = Date.now()): UsageSnapshot | undefined {
    const entry = this.entries.get(key)
    if (entry === undefined) return undefined
    if (nowMs - entry.fetchedAtMs >= this.timeToLiveMs) {
      this.entries.delete(key)
      return undefined
    }
    return entry.snapshot
  }

  set(key: string, snapshot: UsageSnapshot, fetchedAtMs = Date.now()): void {
    this.entries.set(key, { snapshot, fetchedAtMs })
  }
}
