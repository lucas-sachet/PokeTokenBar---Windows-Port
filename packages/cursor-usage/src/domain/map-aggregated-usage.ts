import type { AggregatedUsageEventsResponse, ModelUsage, UsageSnapshot } from "./types.js"

const maxSafeInteger = BigInt(Number.MAX_SAFE_INTEGER)

export function toSafeNumber(value: bigint | number, fieldName: string): number {
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error(`${fieldName} is not a finite number`)
    return value
  }
  if (value < 0n) throw new Error(`${fieldName} is negative`)
  if (value > maxSafeInteger) throw new Error(`${fieldName} exceeds Number.MAX_SAFE_INTEGER`)
  return Number(value)
}

export function mapAggregatedUsageToSnapshot(
  response: AggregatedUsageEventsResponse,
  periodStart: Date,
  periodEnd: Date
): UsageSnapshot {
  const inputTokens = toSafeNumber(response.totalInputTokens, "totalInputTokens")
  const outputTokens = toSafeNumber(response.totalOutputTokens, "totalOutputTokens")
  const cacheWriteTokens = toSafeNumber(response.totalCacheWriteTokens, "totalCacheWriteTokens")
  const cacheReadTokens = toSafeNumber(response.totalCacheReadTokens, "totalCacheReadTokens")

  return {
    periodStart,
    periodEnd,
    inputTokens,
    outputTokens,
    cacheWriteTokens,
    cacheReadTokens,
    totalTokens: inputTokens + outputTokens + cacheWriteTokens + cacheReadTokens,
    totalCostCents: response.totalCostCents,
    models: mergeModelAggregations(response.aggregations),
  }
}

export function mergeModelAggregations(
  aggregations: AggregatedUsageEventsResponse["aggregations"]
): ModelUsage[] {
  const mergedByIntent = new Map<string, ModelUsage>()
  const models: ModelUsage[] = []

  for (const row of aggregations) {
    const modelIntent = row.modelIntent
    const inputTokens = toSafeNumber(row.inputTokens, "model.inputTokens")
    const outputTokens = toSafeNumber(row.outputTokens, "model.outputTokens")
    const cacheWriteTokens = toSafeNumber(row.cacheWriteTokens, "model.cacheWriteTokens")
    const cacheReadTokens = toSafeNumber(row.cacheReadTokens, "model.cacheReadTokens")
    const existing = mergedByIntent.get(modelIntent)
    if (existing === undefined) {
      const created: ModelUsage = {
        modelIntent,
        inputTokens,
        outputTokens,
        cacheWriteTokens,
        cacheReadTokens,
        totalTokens: inputTokens + outputTokens + cacheWriteTokens + cacheReadTokens,
        totalCostCents: row.totalCents,
      }
      mergedByIntent.set(modelIntent, created)
      models.push(created)
      continue
    }
    existing.inputTokens += inputTokens
    existing.outputTokens += outputTokens
    existing.cacheWriteTokens += cacheWriteTokens
    existing.cacheReadTokens += cacheReadTokens
    existing.totalTokens =
      existing.inputTokens + existing.outputTokens + existing.cacheWriteTokens + existing.cacheReadTokens
    existing.totalCostCents += row.totalCents
  }

  return models
}
