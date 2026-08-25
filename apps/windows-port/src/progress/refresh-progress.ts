import {
  applyGrowthUsage,
  calculateTokenProgress,
  computeUsageDelta,
  eggHatchThreshold,
  emptyClaimedUsageLedger,
  emptyCompanionGrowthState,
  hatch,
  toCompanionGrowthInput,
  type CompanionGrowthState,
  type HatchLine,
  type TokenProgress,
} from "@poketokenbar/token-progress"
import type { ProgressStateStore } from "../persistence/progress-state.js"
import type { UsageSnapshot } from "../usage/usage-provider.js"
import { toUsageObservation } from "./to-usage-observation.js"

export interface RefreshProgressDependencies {
  fetchSnapshot: () => Promise<UsageSnapshot>
  progressStateStore: ProgressStateStore
  hatchLine?: HatchLine | null
  selectHatchLine?: () => HatchLine | null
}

function canAttemptHatch(growth: CompanionGrowthState): boolean {
  return growth.active == null && growth.eggUsage >= eggHatchThreshold
}

function hatchLineForRefresh(
  dependencies: RefreshProgressDependencies,
  growth: CompanionGrowthState
): HatchLine | null {
  if (!canAttemptHatch(growth)) return null
  if (Object.hasOwn(dependencies, "hatchLine")) return dependencies.hatchLine ?? null
  if (dependencies.selectHatchLine === undefined) return null
  return dependencies.selectHatchLine()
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
  let nextGrowth = applyGrowthUsage(existing.growth, delta)
  const hatchLine = hatchLineForRefresh(dependencies, nextGrowth)
  if (hatchLine != null) nextGrowth = hatch(nextGrowth, hatchLine)

  await dependencies.progressStateStore.save({
    ledger: nextLedger,
    growth: nextGrowth,
  })

  return calculateTokenProgress({ totalTokens: snapshot.totalTokens }, toCompanionGrowthInput(nextGrowth))
}
