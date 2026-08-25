import type { UsageObservation } from "@poketokenbar/token-progress"
import type { UsageSnapshot } from "../usage/usage-provider.js"

export const cursorProviderId = "cursor"

export function toUsageObservation(snapshot: UsageSnapshot): UsageObservation {
  return {
    providerId: cursorProviderId,
    periodKey: snapshot.periodStart.toISOString(),
    tokens: snapshot.totalTokens,
  }
}