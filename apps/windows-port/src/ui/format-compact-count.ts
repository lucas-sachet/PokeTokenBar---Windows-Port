/** Swift `TokenFormatter.compact` — 987, 12.3K, 190.6M, 1.24B */
export function formatCompactCount(value: number): string {
  const integerValue = Math.trunc(value)
  const magnitude = Math.abs(integerValue)
  const sign = integerValue < 0 ? "-" : ""
  if (magnitude < 1_000) return `${integerValue}`
  if (magnitude < 1_000_000) return sign + trimCompact(magnitude / 1_000, 1) + "K"
  if (magnitude < 1_000_000_000) return sign + trimCompact(magnitude / 1_000_000, 1) + "M"
  return sign + trimCompact(magnitude / 1_000_000_000, 2) + "B"
}

function trimCompact(value: number, decimals: number): string {
  let text = value.toFixed(decimals)
  while (text.endsWith("0")) text = text.slice(0, -1)
  if (text.endsWith(".")) text = text.slice(0, -1)
  return text
}

/** Swift `TokenFormatter.percent` — whole numbers have no decimal. */
export function formatProgressPercentLabel(value: number): string {
  const clamped = Math.min(100, Math.max(0, value))
  const rounded = Math.round(clamped * 10) / 10
  if (Number.isInteger(rounded)) return `${rounded}`
  return rounded.toFixed(1)
}
