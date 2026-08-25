import { refreshProgress } from "./refresh-progress.js"
import { validationHatchLine } from "./validation-hatch-line.js"
import type { ProgressState, ProgressStateStore } from "../persistence/progress-state.js"
import type { UsageSnapshot } from "../usage/usage-provider.js"
import type { TokenProgress } from "@poketokenbar/token-progress"

export interface ProgressValidationRound {
  before: ProgressState | null
  after: ProgressState | null
  progress: TokenProgress
  lifetimeDelta: number
}

export async function runProgressValidationRound(
  snapshot: UsageSnapshot,
  progressStateStore: ProgressStateStore
): Promise<ProgressValidationRound> {
  const before = await progressStateStore.load()
  const progress = await refreshProgress({
    fetchSnapshot: async () => snapshot,
    progressStateStore,
    hatchLine: validationHatchLine,
  })
  const after = await progressStateStore.load()
  const previousLifetime = before?.growth.usedSinceInstall ?? 0
  const nextLifetime = after?.growth.usedSinceInstall ?? 0
  return {
    before,
    after,
    progress,
    lifetimeDelta: nextLifetime - previousLifetime,
  }
}