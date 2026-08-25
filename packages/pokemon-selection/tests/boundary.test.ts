import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { test } from "node:test"
import { fileURLToPath } from "node:url"

const sourceRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "src")

test("selection package does not import Cursor, Windows Port, or the growth machine", () => {
  const files = fs.readdirSync(sourceRoot).filter((name) => name.endsWith(".ts"))
  const forbidden = [
    "ItemTable",
    "fetchCursorUsageSnapshot",
    "api2.cursor.sh",
    "windows-port",
    "refreshProgress",
    "growth-machine",
    "applyGrowthUsage",
  ]
  for (const file of files) {
    const source = fs.readFileSync(path.join(sourceRoot, file), "utf8")
    for (const token of forbidden) {
      assert.equal(source.includes(token), false, `${file} must not contain ${token}`)
    }
  }
})
