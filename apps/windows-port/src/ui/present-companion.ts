import type { CompanionSnapshot } from "../progress/refresh-companion.js"

export interface CompanionWindowModel {
  glyph: string
  title: string
  progressPercent: number
  xpText: string
  remainingText: string
  tokensText: string
  isEgg: boolean
}

function formatCount(value: number): string {
  return Math.max(0, Math.trunc(value)).toLocaleString("en-US")
}

export function presentCompanion(snapshot: CompanionSnapshot): CompanionWindowModel {
  const isEgg = snapshot.growth.active == null
  const progressPercent = Math.min(100, Math.max(0, snapshot.progress.progressPercent))
  return {
    glyph: isEgg ? "🥚" : "◆",
    title: isEgg ? "EGG" : `STAGE ${snapshot.progress.level}`,
    progressPercent,
    xpText: `${formatCount(snapshot.progress.xp)} XP`,
    remainingText: isEgg
      ? `${formatCount(snapshot.progress.tokensToNext)} to hatch`
      : `${formatCount(snapshot.progress.tokensToNext)} to next`,
    tokensText: `${formatCount(snapshot.progress.totalTokens)} tokens`,
    isEgg,
  }
}
