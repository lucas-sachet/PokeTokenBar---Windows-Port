import type { UsageRefreshFailureKind } from "./classify-usage-refresh-error.js"

export interface PresentRefreshStatusOptions {
  kind: UsageRefreshFailureKind
  hasSavedProgress: boolean
}

export function presentRefreshStatus(options: PresentRefreshStatusOptions): string {
  if (options.hasSavedProgress) {
    if (options.kind === "offline") return "Usage is offline. Last saved progress is still shown."
    return "Could not refresh usage. Last saved progress is still shown."
  }
  if (options.kind === "offline") {
    return "Usage is offline. Progress will appear when Cursor is reachable."
  }
  return "Companion refresh failed."
}
