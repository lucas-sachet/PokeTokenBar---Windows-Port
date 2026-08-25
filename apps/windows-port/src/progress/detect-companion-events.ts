import { currentSpeciesID, type CompanionGrowthState, type MonState } from "@poketokenbar/token-progress"

export type CompanionGrowthEventKind = "hatch" | "evolve" | "graduate"

export interface CompanionGrowthEvent {
  kind: CompanionGrowthEventKind
  speciesId: number | null
  shiny: boolean
}

function activeMon(growth: CompanionGrowthState | null | undefined): MonState | null {
  if (growth == null) return null
  return growth.active ?? null
}

export function detectCompanionEvents(
  previous: CompanionGrowthState | null | undefined,
  next: CompanionGrowthState | null | undefined
): CompanionGrowthEvent[] {
  const before = activeMon(previous)
  const after = activeMon(next)
  const events: CompanionGrowthEvent[] = []

  if (before == null && after != null) {
    events.push({
      kind: "hatch",
      speciesId: currentSpeciesID(after),
      shiny: after.shiny === true,
    })
  }

  if (before != null && after != null && after.stageIndex > before.stageIndex) {
    events.push({
      kind: "evolve",
      speciesId: currentSpeciesID(after),
      shiny: after.shiny === true,
    })
  }

  if (before != null && after == null) {
    events.push({
      kind: "graduate",
      speciesId: currentSpeciesID(before),
      shiny: before.shiny === true,
    })
  }

  return events
}
