import {
  emptyCompanionGrowthState,
  type CompanionGrowthState,
  type HatchLine,
  type TokenProgress,
} from "@poketokenbar/token-progress"
import type { ProgressStateStore } from "../persistence/progress-state.js"
import type { UsageSnapshot } from "../usage/usage-provider.js"
import { detectCompanionEvents, type CompanionGrowthEvent } from "./detect-companion-events.js"
import { refreshProgress } from "./refresh-progress.js"
import { selectLiveHatchLine } from "./select-live-hatch-line.js"

export type { CompanionGrowthEvent } from "./detect-companion-events.js"

export interface CompanionSnapshot {
  progress: TokenProgress
  growth: CompanionGrowthState
  events?: CompanionGrowthEvent[]
}

export interface RefreshCompanionDependencies {
  fetchSnapshot: () => Promise<UsageSnapshot>
  progressStateStore: ProgressStateStore
  selectHatchLine?: () => HatchLine | null
}

export async function refreshCompanion(
  dependencies: RefreshCompanionDependencies
): Promise<CompanionSnapshot> {
  const previous = await dependencies.progressStateStore.load()
  const progress = await refreshProgress({
    fetchSnapshot: dependencies.fetchSnapshot,
    progressStateStore: dependencies.progressStateStore,
    selectHatchLine: dependencies.selectHatchLine ?? selectLiveHatchLine,
  })
  const stored = await dependencies.progressStateStore.load()
  const growth = stored?.growth ?? emptyCompanionGrowthState()
  return {
    progress,
    growth,
    events: detectCompanionEvents(previous?.growth, growth),
  }
}
