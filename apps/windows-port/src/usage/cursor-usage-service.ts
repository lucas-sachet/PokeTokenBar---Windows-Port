import type { UsageSnapshot } from "./usage-provider.js"
import type { UsageProvider } from "./usage-provider.js"

export class CursorUsageService {
  constructor(private readonly usageProvider: UsageProvider) {}

  fetchSnapshot(): Promise<UsageSnapshot> {
    return this.usageProvider.fetchSnapshot()
  }
}
