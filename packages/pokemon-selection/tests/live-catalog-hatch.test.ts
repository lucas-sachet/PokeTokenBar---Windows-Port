import assert from "node:assert/strict"
import { test } from "node:test"
import { resolveHatchLine } from "@poketokenbar/pokemon-catalog"
import { isPokemonNature } from "@poketokenbar/token-progress"
import { rollLiveCatalogHatch } from "../src/index.js"

test("live catalog hatch returns a real catalog line with identity", () => {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const hatchLine = rollLiveCatalogHatch()
    assert.ok(hatchLine)
    assert.ok(hatchLine.baseID !== undefined)
    const { shiny, nature, ...species } = hatchLine
    assert.deepEqual(species, resolveHatchLine(hatchLine.baseID))
    assert.equal(typeof shiny, "boolean")
    assert.ok(nature !== undefined && isPokemonNature(nature))
  }
})
