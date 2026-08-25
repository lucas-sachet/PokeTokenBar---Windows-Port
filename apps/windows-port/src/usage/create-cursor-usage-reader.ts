import { fetchCursorUsageSnapshot as readCursorUsagePackage } from "@poketokenbar/cursor-usage"
import type { UsageProvider } from "./usage-provider.js"

export function createCursorUsageReader(): UsageProvider {
  return {
    fetchSnapshot: () => readCursorUsagePackage(),
  }
}
