import {
  emptyCompanionGrowthState,
  type ClaimedUsageLedger,
} from "@poketokenbar/token-progress"
import type { ProgressStateStore } from "./progress-state.js"
import type { UsageLedgerStore } from "./usage-ledger-store.js"

export function createUsageLedgerStore(progressStateStore: ProgressStateStore): UsageLedgerStore {
  return {
    async load(): Promise<ClaimedUsageLedger | null> {
      const document = await progressStateStore.load()
      return document?.ledger ?? null
    },

    async save(ledger: ClaimedUsageLedger): Promise<void> {
      const existing = await progressStateStore.load()
      await progressStateStore.save({
        ledger: {
          installBaselineSet: ledger.installBaselineSet,
          periodKey: ledger.periodKey,
          claimedTokensByProvider: { ...ledger.claimedTokensByProvider },
        },
        growth: existing?.growth ?? emptyCompanionGrowthState(),
      })
    },
  }
}