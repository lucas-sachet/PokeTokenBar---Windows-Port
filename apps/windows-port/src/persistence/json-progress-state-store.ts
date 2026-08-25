import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises"
import { randomBytes } from "node:crypto"
import path from "node:path"
import type { ClaimedUsageLedger, CompanionGrowthState, MonState, Rarity } from "@poketokenbar/token-progress"
import { isPokemonNature } from "@poketokenbar/token-progress"
import type { ProgressState, ProgressStateStore } from "./progress-state.js"

function cloneProgressState(state: ProgressState): ProgressState {
  return {
    ledger: {
      installBaselineSet: state.ledger.installBaselineSet,
      periodKey: state.ledger.periodKey,
      claimedTokensByProvider: { ...state.ledger.claimedTokensByProvider },
    },
    growth: {
      usedSinceInstall: state.growth.usedSinceInstall,
      eggUsage: state.growth.eggUsage,
      active: state.growth.active == null ? null : cloneMonState(state.growth.active),
    },
  }
}

function cloneMonState(mon: MonState): MonState {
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function parseNonNegativeNumber(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return null
  return value
}

function parseClaimedTokensByProvider(value: unknown): Record<string, number> | null {
  if (!isRecord(value)) return null
  const claimedTokensByProvider: Record<string, number> = {}
  for (const [providerId, tokens] of Object.entries(value)) {
    const parsed = parseNonNegativeNumber(tokens)
    if (parsed === null) return null
    claimedTokensByProvider[providerId] = parsed
  }
  return claimedTokensByProvider
}

function parseLedger(value: unknown): ClaimedUsageLedger | null {
  if (!isRecord(value)) return null
  if (typeof value.installBaselineSet !== "boolean") return null
  if (typeof value.periodKey !== "string") return null
  const claimedTokensByProvider = parseClaimedTokensByProvider(value.claimedTokensByProvider)
  if (claimedTokensByProvider === null) return null
  return {
    installBaselineSet: value.installBaselineSet,
    periodKey: value.periodKey,
    claimedTokensByProvider,
  }
}

const rarities: ReadonlySet<string> = new Set(["common", "uncommon", "rare", "legendary"])

function parseRarity(value: unknown): Rarity | null {
  if (typeof value !== "string" || !rarities.has(value)) return null
  return value as Rarity
}

function parseSpeciesIDList(value: unknown): number[] | null {
  if (!Array.isArray(value) || value.length === 0) return null
  const speciesIDs: number[] = []
  for (const entry of value) {
    if (typeof entry !== "number" || !Number.isInteger(entry) || entry < 1) return null
    speciesIDs.push(entry)
  }
  return speciesIDs
}

function parseMonState(value: unknown): MonState | null {
  if (!isRecord(value)) return null
  const rarity = parseRarity(value.rarity)
  const totalForms = parseNonNegativeNumber(value.totalForms)
  const stageIndex = parseNonNegativeNumber(value.stageIndex)
  const usedAtStage = parseNonNegativeNumber(value.usedAtStage)
  if (rarity === null || totalForms === null || stageIndex === null || usedAtStage === null) return null
  const mon: MonState = { rarity, totalForms, stageIndex, usedAtStage }
  if (typeof value.baseID === "number" && Number.isInteger(value.baseID) && value.baseID >= 1) {
    mon.baseID = value.baseID
  }
  const pathIDs = parseSpeciesIDList(value.pathIDs)
  if (pathIDs !== null) mon.pathIDs = pathIDs
  const plannedPathIDs = parseSpeciesIDList(value.plannedPathIDs)
  if (plannedPathIDs !== null) mon.plannedPathIDs = plannedPathIDs
  if (typeof value.shiny === "boolean") mon.shiny = value.shiny
  if (typeof value.nature === "string" && isPokemonNature(value.nature)) mon.nature = value.nature
  return mon
}

function parseGrowth(value: unknown): CompanionGrowthState | null {
  if (!isRecord(value)) return null
  const usedSinceInstall = parseNonNegativeNumber(value.usedSinceInstall)
  const eggUsage = parseNonNegativeNumber(value.eggUsage)
  if (usedSinceInstall === null || eggUsage === null) return null
  if (!Object.hasOwn(value, "active") || value.active === null) {
    return { usedSinceInstall, eggUsage, active: null }
  }
  const active = parseMonState(value.active)
  if (active === null) return { usedSinceInstall, eggUsage, active: null }
  return { usedSinceInstall, eggUsage, active }
}

function parseProgressState(value: unknown): ProgressState | null {
  if (!isRecord(value)) return null
  const ledger = parseLedger(value.ledger)
  const growth = parseGrowth(value.growth)
  if (ledger === null || growth === null) return null
  return { ledger, growth }
}

async function quarantineCorruptFile(filePath: string, raw: string): Promise<void> {
  await writeFile(`${filePath}.corrupt`, raw, "utf8").catch(() => undefined)
  await rm(filePath, { force: true }).catch(() => undefined)
}

async function replaceFileAtomically(filePath: string, contents: string): Promise<void> {
  const directory = path.dirname(filePath)
  await mkdir(directory, { recursive: true })
  const temporaryPath = path.join(
    directory,
    `${path.basename(filePath)}.${process.pid}.${randomBytes(6).toString("hex")}.tmp`
  )
  await writeFile(temporaryPath, contents, "utf8")
  try {
    await rename(temporaryPath, filePath)
  } catch {
    await rm(filePath, { force: true })
    await rename(temporaryPath, filePath)
  }
}

export function createJsonProgressStateStore(filePath: string): ProgressStateStore {
  return {
    async load(): Promise<ProgressState | null> {
      let raw: string
      try {
        raw = await readFile(filePath, "utf8")
      } catch (error) {
        const code = (error as NodeJS.ErrnoException).code
        if (code === "ENOENT") return null
        throw error
      }

      let parsed: unknown
      try {
        parsed = JSON.parse(raw)
      } catch {
        await quarantineCorruptFile(filePath, raw)
        return null
      }

      const state = parseProgressState(parsed)
      if (state === null) {
        await quarantineCorruptFile(filePath, raw)
        return null
      }
      return state
    },

    async save(state: ProgressState): Promise<void> {
      const snapshot = cloneProgressState(state)
      const serialized = `${JSON.stringify(
        {
          ledger: {
            installBaselineSet: snapshot.ledger.installBaselineSet,
            periodKey: snapshot.ledger.periodKey,
            claimedTokensByProvider: snapshot.ledger.claimedTokensByProvider,
          },
          growth: {
            usedSinceInstall: snapshot.growth.usedSinceInstall,
            eggUsage: snapshot.growth.eggUsage,
            active: snapshot.growth.active,
          },
        },
        null,
        2
      )}\n`
      await replaceFileAtomically(filePath, serialized)
    },
  }
}