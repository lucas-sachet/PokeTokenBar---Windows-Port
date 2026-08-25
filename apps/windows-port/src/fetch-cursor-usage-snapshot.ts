import { CursorUsageService } from "./usage/cursor-usage-service.js"
import { createCursorUsageReader } from "./usage/create-cursor-usage-reader.js"
import type { UsageProvider } from "./usage/usage-provider.js"
import type { UsageSnapshot } from "./usage/usage-provider.js"

export function fetchCursorUsageSnapshot(
  usageProvider: UsageProvider = createCursorUsageReader()
): Promise<UsageSnapshot> {
  return new CursorUsageService(usageProvider).fetchSnapshot()
}
