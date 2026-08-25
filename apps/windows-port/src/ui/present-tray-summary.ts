import type { CompanionWindowModel } from "./present-companion.js"

export interface TraySummaryModel {
  tooltip: string
  headline: string
  detail: string
}

export function presentTraySummary(model: CompanionWindowModel): TraySummaryModel {
  const stageSuffix = model.stageText.length > 0 ? ` ${model.stageText}` : ""
  return {
    tooltip: model.isEgg ? `EGG ${model.progressPercent}%` : `${model.title}${stageSuffix}`,
    headline: `${model.glyph} ${model.title}`,
    detail: model.remainingText,
  }
}
