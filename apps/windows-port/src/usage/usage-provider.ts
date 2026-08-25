import type { UsageSnapshot } from "@poketokenbar/cursor-usage"

export type { UsageSnapshot }

export interface UsageProvider {
  fetchSnapshot(): Promise<UsageSnapshot>
}
