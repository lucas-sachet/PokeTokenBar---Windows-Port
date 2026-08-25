import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { test } from "node:test"
import { fileURLToPath } from "node:url"

const rendererRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "renderer")

test("companion window does not recompute XP or hatch rules", () => {
  const files = fs.readdirSync(rendererRoot).filter((name) => name.endsWith(".tsx") || name.endsWith(".ts"))
  const forbidden = ["phaseThreshold", "applyGrowthUsage", "eggHatchThreshold", "rollHatch", "ItemTable"]
  for (const file of files) {
    const source = fs.readFileSync(path.join(rendererRoot, file), "utf8")
    for (const token of forbidden) {
      assert.equal(source.includes(token), false, `${file} must not contain ${token}`)
    }
  }
})
