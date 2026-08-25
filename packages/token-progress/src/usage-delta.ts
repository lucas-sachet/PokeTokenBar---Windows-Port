import type { ClaimedUsageLedger, UsageDeltaResult, UsageObservation } from "./types.js"

function copyLedger(ledger: ClaimedUsageLedger): ClaimedUsageLedger {
  return {
    installBaselineSet: ledger.installBaselineSet,
    periodKey: ledger.periodKey,
    claimedTokensByProvider: { ...ledger.claimedTokensByProvider },
  }
}

function nonNegative(tokens: number): number {
  if (!Number.isFinite(tokens) || tokens < 0) return 0
  return tokens
}

export function emptyClaimedUsageLedger(): ClaimedUsageLedger {
  return {
    installBaselineSet: false,
    periodKey: "",
    claimedTokensByProvider: {},
  }
}

export function computeUsageDelta(
  observation: UsageObservation,
  ledger: ClaimedUsageLedger
): UsageDeltaResult {
  const observedTokens = nonNegative(observation.tokens)
  const nextLedger = copyLedger(ledger)

  if (!ledger.installBaselineSet) {
    nextLedger.installBaselineSet = true
    nextLedger.periodKey = observation.periodKey
    nextLedger.claimedTokensByProvider[observation.providerId] = observedTokens
    return { delta: 0, nextLedger }
  }

  if (observation.periodKey !== ledger.periodKey) {
    const resetClaimed: Record<string, number> = {}
    for (const providerId of Object.keys(ledger.claimedTokensByProvider)) {
      resetClaimed[providerId] = 0
    }
    resetClaimed[observation.providerId] = observedTokens
    nextLedger.periodKey = observation.periodKey
    nextLedger.claimedTokensByProvider = resetClaimed
    return { delta: observedTokens, nextLedger }
  }

  const previous = ledger.claimedTokensByProvider[observation.providerId]
  if (previous === undefined) {
    nextLedger.claimedTokensByProvider[observation.providerId] = observedTokens
    return { delta: 0, nextLedger }
  }

  if (observedTokens < previous) {
    nextLedger.claimedTokensByProvider[observation.providerId] = observedTokens
    return { delta: 0, nextLedger }
  }

  const delta = observedTokens - previous
  nextLedger.claimedTokensByProvider[observation.providerId] = observedTokens
  return { delta, nextLedger }
}
