import { WindowsCursorUsageAdapter } from "./cursor/windows-cursor-usage-adapter.js"
import type { UsageSnapshot } from "./domain/types.js"

export async function fetchCursorUsageSnapshot(): Promise<UsageSnapshot> {
  return new WindowsCursorUsageAdapter().fetchSnapshot()
}
