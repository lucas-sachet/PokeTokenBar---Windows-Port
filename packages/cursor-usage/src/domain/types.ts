export interface ModelUsage {
  modelIntent: string
  inputTokens: number
  outputTokens: number
  cacheWriteTokens: number
  cacheReadTokens: number
  totalTokens: number
  totalCostCents: number
}

export interface UsageSnapshot {
  periodStart: Date
  periodEnd: Date
  inputTokens: number
  outputTokens: number
  cacheWriteTokens: number
  cacheReadTokens: number
  totalTokens: number
  totalCostCents: number
  models: ModelUsage[]
}

export interface AggregatedUsageModelRow {
  modelIntent: string
  inputTokens: bigint | number
  outputTokens: bigint | number
  cacheWriteTokens: bigint | number
  cacheReadTokens: bigint | number
  totalCents: number
}

export interface AggregatedUsageEventsResponse {
  totalInputTokens: bigint | number
  totalOutputTokens: bigint | number
  totalCacheWriteTokens: bigint | number
  totalCacheReadTokens: bigint | number
  totalCostCents: number
  aggregations: AggregatedUsageModelRow[]
}
