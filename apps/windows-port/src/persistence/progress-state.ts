import type { ClaimedUsageLedger, CompanionGrowthState } from "@poketokenbar/token-progress"

export interface ProgressState {
  ledger: ClaimedUsageLedger
  growth: CompanionGrowthState
}

export interface ProgressStateStore {
  load(): Promise<ProgressState | null>
  save(state: ProgressState): Promise<void>
}