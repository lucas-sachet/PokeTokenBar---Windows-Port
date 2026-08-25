import { fetchCursorUsageSnapshot } from "../fetch-cursor-usage-snapshot.js"
import { createJsonProgressStateStore } from "../persistence/json-progress-state-store.js"
import { resolveProgressStateFilePath } from "../persistence/windows-progress-state-path.js"
import type { UsageSnapshot } from "../usage/usage-provider.js"
import { refreshCompanion, type CompanionSnapshot } from "./refresh-companion.js"
import { selectLiveHatchLine } from "./select-live-hatch-line.js"
import type { HatchLine } from "@poketokenbar/token-progress"

export interface ProductionCompanionRefreshOptions {
  environment?: NodeJS.ProcessEnv
  fetchSnapshot?: () => Promise<UsageSnapshot>
  selectHatchLine?: () => HatchLine | null
}

export function createProductionCompanionRefresh(
  options: ProductionCompanionRefreshOptions = {}
): () => Promise<CompanionSnapshot> {
  const progressStateStore = createJsonProgressStateStore(
    resolveProgressStateFilePath(options.environment ?? process.env)
  )
  const fetchSnapshot = options.fetchSnapshot ?? fetchCursorUsageSnapshot
  const selectHatchLine = options.selectHatchLine ?? selectLiveHatchLine
  return async () =>
    refreshCompanion({
      fetchSnapshot,
      progressStateStore,
      selectHatchLine,
    })
}
