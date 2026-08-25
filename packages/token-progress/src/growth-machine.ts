import { eggHatchThreshold } from "./constants.js"
import { phaseThreshold } from "./growth.js"
import type { CompanionGrowthState, HatchLine, MonState } from "./types.js"

const evolveLoopGuardLimit = 50

export function cloneMonState(mon: MonState): MonState {
  const cloned: MonState = {
    rarity: mon.rarity,
    totalForms: mon.totalForms,
    stageIndex: mon.stageIndex,
    usedAtStage: mon.usedAtStage,
  }
  if (mon.baseID !== undefined) cloned.baseID = mon.baseID
  if (mon.pathIDs !== undefined) cloned.pathIDs = [...mon.pathIDs]
  if (mon.plannedPathIDs !== undefined) cloned.plannedPathIDs = [...mon.plannedPathIDs]
  if (mon.shiny !== undefined) cloned.shiny = mon.shiny
  if (mon.nature !== undefined) cloned.nature = mon.nature
  return cloned
}

export function currentSpeciesID(mon: MonState): number | null {
  const realized = mon.pathIDs
  if (realized !== undefined && realized.length > 0) {
    const pathIndex = Math.min(Math.max(0, mon.stageIndex), realized.length - 1)
    return realized[pathIndex] ?? null
  }
  const planned = mon.plannedPathIDs
  if (planned === undefined || planned.length === 0) return null
  const plannedIndex = Math.min(Math.max(0, mon.stageIndex), planned.length - 1)
  return planned[plannedIndex] ?? null
}

export function cloneCompanionGrowthState(growth: CompanionGrowthState): CompanionGrowthState {
  const cloned: CompanionGrowthState = {
    usedSinceInstall: growth.usedSinceInstall,
    eggUsage: growth.eggUsage,
  }
  if (!Object.hasOwn(growth, "active")) return cloned
  cloned.active = growth.active == null ? null : cloneMonState(growth.active)
  return cloned
}

function hasActivePokemon(growth: CompanionGrowthState): growth is CompanionGrowthState & {
  active: MonState
} {
  return growth.active != null
}

function normalizedFormCount(totalForms: number): number {
  if (!Number.isFinite(totalForms) || totalForms < 1) return 1
  return totalForms
}

function graduateToEgg(growth: CompanionGrowthState): CompanionGrowthState {
  const next: CompanionGrowthState = {
    usedSinceInstall: growth.usedSinceInstall,
    eggUsage: 0,
    active: null,
  }
  return next
}

/**
 * Advance an active companion's stage XP and evolve/graduate with carry.
 * Does not credit usedSinceInstall — claimed lifetime is applied by applyGrowthUsage only.
 */
export function applyActiveUsage(
  growth: CompanionGrowthState,
  delta: number
): CompanionGrowthState {
  if (!hasActivePokemon(growth)) return cloneCompanionGrowthState(growth)
  const increment = Number.isFinite(delta) && delta > 0 ? delta : 0
  if (increment === 0) return cloneCompanionGrowthState(growth)

  const rarity = growth.active.rarity
  const totalForms = normalizedFormCount(growth.active.totalForms)
  const plannedPathIDs = growth.active.plannedPathIDs
  let stageIndex = Math.max(0, growth.active.stageIndex)
  let usedAtStage = Math.max(0, growth.active.usedAtStage) + increment
  let pathIDs = growth.active.pathIDs !== undefined ? [...growth.active.pathIDs] : undefined

  for (let guardCount = 0; guardCount < evolveLoopGuardLimit; guardCount += 1) {
    const threshold = phaseThreshold(rarity, totalForms, stageIndex)
    if (usedAtStage < threshold) break
    const isLastForm = stageIndex >= totalForms - 1
    if (isLastForm) return graduateToEgg(growth)
    usedAtStage -= threshold
    stageIndex += 1
    if (plannedPathIDs !== undefined && plannedPathIDs.length > 0) {
      pathIDs = plannedPathIDs.slice(0, stageIndex + 1)
    }
  }

  const active = cloneMonState(growth.active)
  active.rarity = rarity
  active.totalForms = totalForms
  active.stageIndex = stageIndex
  active.usedAtStage = usedAtStage
  if (pathIDs !== undefined) active.pathIDs = pathIDs

  return {
    usedSinceInstall: growth.usedSinceInstall,
    eggUsage: growth.eggUsage,
    active,
  }
}

export function applyGrowthUsage(growth: CompanionGrowthState, delta: number): CompanionGrowthState {
  if (!Number.isFinite(delta) || delta <= 0) return cloneCompanionGrowthState(growth)

  const withLifetime: CompanionGrowthState = {
    ...cloneCompanionGrowthState(growth),
    usedSinceInstall: Math.max(0, growth.usedSinceInstall) + delta,
  }

  if (!hasActivePokemon(withLifetime)) {
    withLifetime.eggUsage = Math.max(0, growth.eggUsage) + delta
    return withLifetime
  }

  return applyActiveUsage(withLifetime, delta)
}

export function hatch(growth: CompanionGrowthState, line: HatchLine): CompanionGrowthState {
  if (hasActivePokemon(growth)) return cloneCompanionGrowthState(growth)
  if (!Number.isFinite(growth.eggUsage) || growth.eggUsage < eggHatchThreshold) {
    return cloneCompanionGrowthState(growth)
  }

  const overflow = growth.eggUsage - eggHatchThreshold
  const plannedSource = line.plannedPathIDs ?? line.pathIDs
  const plannedPathIDs =
    plannedSource !== undefined && plannedSource.length > 0 ? [...plannedSource] : undefined
  const totalForms =
    plannedPathIDs !== undefined ? plannedPathIDs.length : normalizedFormCount(line.totalForms)
  const baseID = line.baseID ?? plannedPathIDs?.[0]
  const realizedPathIDs = plannedPathIDs !== undefined && baseID !== undefined ? [baseID] : undefined
  const hatched: CompanionGrowthState = {
    usedSinceInstall: growth.usedSinceInstall,
    eggUsage: 0,
    active: {
      rarity: line.rarity,
      totalForms,
      stageIndex: 0,
      usedAtStage: 0,
      ...(baseID !== undefined ? { baseID } : {}),
      ...(realizedPathIDs !== undefined ? { pathIDs: realizedPathIDs } : {}),
      ...(plannedPathIDs !== undefined ? { plannedPathIDs } : {}),
      ...(line.shiny !== undefined ? { shiny: line.shiny } : {}),
      ...(line.nature !== undefined ? { nature: line.nature } : {}),
    },
  }

  if (overflow <= 0) return hatched
  return applyActiveUsage(hatched, overflow)
}