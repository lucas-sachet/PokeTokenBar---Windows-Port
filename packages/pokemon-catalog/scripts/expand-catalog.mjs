/**
 * One-shot generator: Gen-V hatch bases (id <= 649, no Ditto) from PokéAPI GraphQL.
 * Runtime catalog is the written JSON — the app does not call PokéAPI.
 */
import { writeFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

const graphqlEndpoint = "https://graphql.pokeapi.co/v1beta2"
const maxSpeciesId = 649
const dittoSpeciesId = 132
const pageSize = 100

async function fetchSpeciesPage(offset) {
  const query = `{ pokemonspecies(where: {id: {_lte: ${maxSpeciesId}}}, order_by: {id: asc}, limit: ${pageSize}, offset: ${offset}) { id name capture_rate is_legendary is_mythical evolves_from_species_id } }`
  const response = await fetch(graphqlEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
  })
  if (!response.ok) {
    throw new Error(`GraphQL HTTP ${response.status}`)
  }
  const payload = await response.json()
  if (payload.errors?.[0] != null) {
    throw new Error(payload.errors[0].message)
  }
  return payload.data?.pokemonspecies ?? []
}

async function fetchAllSpecies() {
  const rows = []
  let offset = 0
  for (;;) {
    const page = await fetchSpeciesPage(offset)
    rows.push(...page)
    if (page.length < pageSize) break
    offset += pageSize
  }
  return rows
}

function buildNode(species, childrenByParentId) {
  const children = [...(childrenByParentId.get(species.id) ?? [])].sort((left, right) => left.id - right.id)
  return {
    id: species.id,
    name: species.name,
    evolvesTo: children.map((child) => buildNode(child, childrenByParentId)),
  }
}

const rows = await fetchAllSpecies()
if (rows.length < 150) {
  throw new Error(`catalog fetch too small: ${rows.length}`)
}

const byId = new Map(rows.map((row) => [row.id, row]))
const childrenByParentId = new Map()
for (const row of rows) {
  const parentId = row.evolves_from_species_id
  if (parentId == null) continue
  if (!byId.has(parentId)) continue
  const siblings = childrenByParentId.get(parentId) ?? []
  siblings.push(row)
  childrenByParentId.set(parentId, siblings)
}

const bases = rows
  .filter((row) => row.evolves_from_species_id == null && row.id !== dittoSpeciesId)
  .sort((left, right) => left.id - right.id)
  .map((row) => ({
    id: row.id,
    name: row.name,
    captureRate: row.capture_rate,
    isLegendary: row.is_legendary,
    isMythical: row.is_mythical,
    evolutionTree: buildNode(row, childrenByParentId),
  }))

const catalogPath = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data", "catalog.json")
await writeFile(catalogPath, `${JSON.stringify(bases, null, 2)}\n`, "utf8")
console.log(`wrote ${bases.length} hatch bases to ${catalogPath}`)
