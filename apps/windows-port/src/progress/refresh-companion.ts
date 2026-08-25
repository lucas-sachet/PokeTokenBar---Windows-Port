import {
  emptyCompanionGrowthState,
  type CompanionGrowthState,
  type HatchLine,
  type TokenProgress,
} from "@poketokenbar/token-progress"
import type { ProgressStateStore } from "../persistence/progress-state.js"
import type { UsageSnapshot } from "../usage/usage-provider.js"
import { refreshProgress } from "./refresh-progress.js"
import { selectLiveHatchLine } from "./select-live-hatch-line.js"

export interface CompanionSnapshot {
  progress: TokenProgress
  growth: CompanionGrowthState
}

export interface RefreshCompanionDependencies {
  fetchSnapshot: () => Promise<UsageSnapshot>
  progressStateStore: ProgressStateStore
  selectHatchLine?: () => HatchLine | null
}

export async function refreshCompanion(
  dependencies: RefreshCompanionDependencies
): Promise<CompanionSnapshot> {
  const progress = await refreshProgress({
    fetchSnapshot: dependencies.fetchSnapshot,
    progressStateStore: dependencies.progressStateStore,
    selectHatchLine: dependencies.selectHatchLine ?? selectLiveHatchLine,
  })
  const stored = await dependencies.progressStateStore.load()
  return {
    progress,
    growth: stored?.growth ?? emptyCompanionGrowthState(),
  }
}
