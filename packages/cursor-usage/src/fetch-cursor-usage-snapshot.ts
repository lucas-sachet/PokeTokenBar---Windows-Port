import { WindowsCursorUsageAdapter } from "./cursor/windows-cursor-usage-adapter.js"
import { cursorAccessTokenFromEnvironment } from "./cursor/cursor-access-token-environment.js"
import type { UsageSnapshot } from "./domain/types.js"

export async function fetchCursorUsageSnapshot(): Promise<UsageSnapshot> {
  const injectedAccessToken = cursorAccessTokenFromEnvironment()
  if (injectedAccessToken !== undefined) {
    return new WindowsCursorUsageAdapter({
      readAccessToken: () => injectedAccessToken,
    }).fetchSnapshot()
  }
  return new WindowsCursorUsageAdapter().fetchSnapshot()
}
