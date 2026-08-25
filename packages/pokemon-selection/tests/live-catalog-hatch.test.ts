import assert from "node:assert/strict"
import { test } from "node:test"
import { resolveHatchLine } from "@poketokenbar/pokemon-catalog"
import { rollLiveCatalogHatch } from "../src/index.js"

test("live catalog hatch returns a real catalog line", () => {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const hatchLine = rollLiveCatalogHatch()
    assert.ok(hatchLine)
    assert.ok(hatchLine.baseID !== undefined)
    assert.deepEqual(hatchLine, resolveHatchLine(hatchLine.baseID))
  }
})
