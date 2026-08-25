export function pickWeightedIndex(weights: readonly number[], draw: number): number | null {
  if (weights.length === 0) return null
  let totalWeight = 0
  for (const weight of weights) totalWeight += weight
  if (totalWeight <= 0) return null

  let remaining = draw
  if (!Number.isFinite(remaining)) remaining = 0
  remaining = Math.trunc(remaining)
  remaining %= totalWeight
  if (remaining < 0) remaining += totalWeight

  for (let candidateIndex = 0; candidateIndex < weights.length; candidateIndex += 1) {
    remaining -= weights[candidateIndex] ?? 0
    if (remaining < 0) return candidateIndex
  }
  return weights.length - 1
}
