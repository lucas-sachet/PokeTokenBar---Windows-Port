import type { CompanionSnapshot } from "../progress/refresh-companion.js"
import { currentSpeciesID } from "@poketokenbar/token-progress"
import { formatCompactCount, formatProgressPercentLabel } from "./format-compact-count.js"
import { eggSpriteUrl, pokemonSpriteUrl } from "./pokeapi-sprite-url.js"

export interface CompanionWindowModel {
  glyph: string
  title: string
  stageText: string
  spriteUrl: string
  progressPercent: number
  xpText: string
  remainingText: string
  compactRemainingText: string
  tokensText: string
  progressPercentLabel: string
  isEgg: boolean
}

export interface PresentCompanionOptions {
  speciesName?: (speciesId: number) => string | null
}

function formatCount(value: number): string {
  return Math.max(0, Math.trunc(value)).toLocaleString("en-US")
}

function formatCatalogName(slug: string): string {
  const firstLetter = slug.slice(0, 1)
  return firstLetter.toUpperCase() + slug.slice(1)
}

export function presentCompanion(
  snapshot: CompanionSnapshot,
  options: PresentCompanionOptions = {}
): CompanionWindowModel {
  const active = snapshot.growth.active
  const isEgg = active == null
  const progressPercent = Math.min(100, Math.max(0, snapshot.progress.progressPercent))
  const speciesId = isEgg ? null : currentSpeciesID(active)
  const catalogName = speciesId == null ? null : (options.speciesName?.(speciesId) ?? null)
  const title = isEgg ? "EGG" : catalogName == null ? active.rarity.toUpperCase() : formatCatalogName(catalogName)
  const remainingSuffix = isEgg ? "to hatch" : "to next"
  return {
    glyph: isEgg ? "🥚" : "◆",
    title,
    stageText: isEgg ? "" : `${active.stageIndex + 1} / ${active.totalForms}`,
    spriteUrl: isEgg
      ? eggSpriteUrl()
      : speciesId == null
        ? ""
        : pokemonSpriteUrl(speciesId, active.shiny === true),
    progressPercent,
    progressPercentLabel: formatProgressPercentLabel(progressPercent),
    xpText: `${formatCount(snapshot.progress.xp)} XP`,
    remainingText: `${formatCount(snapshot.progress.tokensToNext)} ${remainingSuffix}`,
    compactRemainingText: `${formatCompactCount(snapshot.progress.tokensToNext)} ${remainingSuffix}`,
    tokensText: `${formatCount(snapshot.progress.totalTokens)} tokens`,
    isEgg,
  }
}
