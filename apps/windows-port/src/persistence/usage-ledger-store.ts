import type { ClaimedUsageLedger } from "@poketokenbar/token-progress"

export interface UsageLedgerStore {
  load(): Promise<ClaimedUsageLedger | null>
  save(ledger: ClaimedUsageLedger): Promise<void>
}