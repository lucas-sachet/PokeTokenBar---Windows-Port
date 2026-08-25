export type UsageRefreshFailureKind = "offline" | "error"

const offlineTokens = [
  "enotfound",
  "eai_again",
  "econnrefused",
  "etimedout",
  "enetunreach",
  "failed to fetch",
  "network",
  "offline",
]

export function classifyUsageRefreshError(error: unknown): UsageRefreshFailureKind {
  const message = error instanceof Error ? error.message : String(error)
  const haystack = message.toLowerCase()
  for (const token of offlineTokens) {
    if (haystack.includes(token)) return "offline"
  }
  return "error"
}
