import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import type { CatalogBaseSpecies, CatalogEvolutionNode } from "./types.js"

const catalogFileUrl = new URL("../../data/catalog.json", import.meta.url)

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function parseEvolutionNode(value: unknown): CatalogEvolutionNode | null {
  if (!isRecord(value)) return null
  if (typeof value.id !== "number" || !Number.isInteger(value.id)) return null
  if (value.id < 1 || value.id > 649) return null
  if (typeof value.name !== "string" || value.name.length === 0) return null
  if (!Array.isArray(value.evolvesTo)) return null
  const evolvesTo: CatalogEvolutionNode[] = []
  for (const child of value.evolvesTo) {
    const parsed = parseEvolutionNode(child)
    if (parsed === null) return null
    evolvesTo.push(parsed)
  }
  return { id: value.id, name: value.name, evolvesTo }
}

function parseBaseSpecies(value: unknown): CatalogBaseSpecies | null {
  if (!isRecord(value)) return null
  if (typeof value.id !== "number" || !Number.isInteger(value.id)) return null
  if (value.id < 1 || value.id > 649) return null
  if (typeof value.name !== "string" || value.name.length === 0) return null
  if (typeof value.captureRate !== "number" || !Number.isFinite(value.captureRate)) return null
  if (typeof value.isLegendary !== "boolean") return null
  if (typeof value.isMythical !== "boolean") return null
  const evolutionTree = parseEvolutionNode(value.evolutionTree)
  if (evolutionTree === null) return null
  if (evolutionTree.id !== value.id) return null
  return {
    id: value.id,
    name: value.name,
    captureRate: value.captureRate,
    isLegendary: value.isLegendary,
    isMythical: value.isMythical,
    evolutionTree,
  }
}

export function loadCatalog(): CatalogBaseSpecies[] {
  const raw = readFileSync(fileURLToPath(catalogFileUrl), "utf8")
  const parsed: unknown = JSON.parse(raw)
  if (!Array.isArray(parsed)) throw new Error("pokemon catalog must be a JSON array")
  const bases: CatalogBaseSpecies[] = []
  const seenIds = new Set<number>()
  for (const entry of parsed) {
    const species = parseBaseSpecies(entry)
    if (species === null) throw new Error("pokemon catalog contains an invalid base species")
    if (seenIds.has(species.id)) throw new Error(`duplicate catalog base id ${species.id}`)
    seenIds.add(species.id)
    bases.push(species)
  }
  return bases
}