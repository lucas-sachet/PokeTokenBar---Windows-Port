import {
  applyUsageDelta,
  calculateTokenProgress,
  computeUsageDelta,
  emptyClaimedUsageLedger,
  emptyCompanionGrowthState,
  toCompanionGrowthInput,
  type TokenProgress,
} from "@poketokenbar/token-progress"
import type { ProgressStateStore } from "../persistence/progress-state.js"
import type { UsageSnapshot } from "../usage/usage-provider.js"
import { toUsageObservation } from "./to-usage-observation.js"

export interface RefreshProgressDependencies {
  fetchSnapshot: () => Promise<UsageSnapshot>
  progressStateStore: ProgressStateStore
}

export async function refreshProgress(
  dependencies: RefreshProgressDependencies
): Promise<TokenProgress> {
  const snapshot = await dependencies.fetchSnapshot()
  const existing = (await dependencies.progressStateStore.load()) ?? {
    ledger: emptyClaimedUsageLedger(),
    growth: emptyCompanionGrowthState(),
  }

  const { delta, nextLedger } = computeUsageDelta(toUsageObservation(snapshot), existing.ledger)
  const nextGrowth = applyUsageDelta(existing.growth, delta)

  await dependencies.progressStateStore.save({
    ledger: nextLedger,
    growth: nextGrowth,
  })

  return calculateTokenProgress({ totalTokens: snapshot.totalTokens }, toCompanionGrowthInput(nextGrowth))
}