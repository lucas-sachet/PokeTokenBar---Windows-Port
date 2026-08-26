import { MemoryUsageCache, usageCacheKey } from "../cache/memory-usage-cache.js"
import {
  createFetchTransport,
  getAggregatedUsageEvents,
  getMonthlyBillingCycle,
  getTeams,
  isOnNewPricing,
  type ConnectTransport,
} from "../connect/dashboard-client.js"
import { mapAggregatedUsageToSnapshot } from "../domain/map-aggregated-usage.js"
import type { UsageSnapshot } from "../domain/types.js"
import { AuthMissingError, IdentityMissingError, InvalidPeriodError } from "../errors.js"
import { readCursorAccessTokenFromItemTable } from "./windows-auth-store.js"
import {
  cursorStateDatabaseExists,
  defaultCursorStateDatabasePath,
} from "./windows-paths.js"

export interface WindowsCursorUsageAdapterOptions {
  databasePath?: string
  transport?: ConnectTransport
  cache?: MemoryUsageCache
  readAccessToken?: (databasePath: string) => string
  now?: () => Date
}

export class WindowsCursorUsageAdapter {
  private readonly cache: MemoryUsageCache
  private lastCacheKey: string | undefined

  constructor(private readonly options: WindowsCursorUsageAdapterOptions = {}) {
    this.cache = options.cache ?? new MemoryUsageCache()
  }

  async fetchSnapshot(): Promise<UsageSnapshot> {
    const databasePath = this.options.databasePath
    let accessToken: string
    if (this.options.readAccessToken != null) {
      accessToken = this.options.readAccessToken(databasePath ?? "")
    } else {
      const resolvedDatabasePath = databasePath ?? defaultCursorStateDatabasePath()
      if (!cursorStateDatabaseExists(resolvedDatabasePath)) {
        throw new AuthMissingError("Cursor state.vscdb was not found")
      }
      accessToken = readCursorAccessTokenFromItemTable(resolvedDatabasePath)
    }

    const nowMs = this.options.now?.().getTime() ?? Date.now()
    if (this.lastCacheKey !== undefined) {
      const cached = this.cache.get(this.lastCacheKey, nowMs)
      if (cached !== undefined) return cached
    }

    const transport =
      this.options.transport ??
      createFetchTransport({
        getAccessToken: () => accessToken,
      })

    const teams = await getTeams(transport)
    const teamId = teams[0]?.id
    if (teamId === undefined) {
      throw new IdentityMissingError("GetTeams returned no team_id")
    }

    const userId = await isOnNewPricing(transport)
    if (userId === undefined) {
      throw new IdentityMissingError("IsOnNewPricing returned no dashboard_user_id")
    }

    const billingCycle = await getMonthlyBillingCycle(transport)
    if (
      billingCycle.startDateEpochMillis <= 0n ||
      billingCycle.endDateEpochMillis <= 0n ||
      billingCycle.endDateEpochMillis <= billingCycle.startDateEpochMillis
    ) {
      throw new InvalidPeriodError()
    }

    const cacheKey = usageCacheKey(teamId, userId)
    const cachedAfterIdentity = this.cache.get(cacheKey, nowMs)
    if (cachedAfterIdentity !== undefined) {
      this.lastCacheKey = cacheKey
      return cachedAfterIdentity
    }

    const response = await getAggregatedUsageEvents(transport, {
      teamId,
      userId,
      startDateEpochMillis: billingCycle.startDateEpochMillis,
      endDateEpochMillis: billingCycle.endDateEpochMillis,
    })

    const snapshot = mapAggregatedUsageToSnapshot(
      response,
      new Date(Number(billingCycle.startDateEpochMillis)),
      new Date(Number(billingCycle.endDateEpochMillis))
    )
    this.cache.set(cacheKey, snapshot, nowMs)
    this.lastCacheKey = cacheKey
    return snapshot
  }
}
