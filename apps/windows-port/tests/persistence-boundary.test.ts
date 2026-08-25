import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { test } from "node:test"
import { fileURLToPath } from "node:url"

const sourceRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "src")

function readSource(relativePath: string): string {
  return fs.readFileSync(path.join(sourceRoot, relativePath), "utf8")
}

test("persistence layer does not mention Cursor, Connect, or XP formulas", () => {
  const files = [
    "persistence/usage-ledger-store.ts",
    "persistence/progress-state.ts",
    "persistence/json-progress-state-store.ts",
    "persistence/create-usage-ledger-store.ts",
    "persistence/windows-progress-state-path.ts",
  ]
  const forbidden = [
    "ItemTable",
    "cursorAuth/accessToken",
    "application/proto",
    "GetAggregatedUsageEvents",
    "api2.cursor.sh",
    "state.vscdb",
    "fetchCursorUsageSnapshot",
    "UsageSnapshot",
    "calculateTokenProgress",
    "phaseThreshold",
  ]
  for (const file of files) {
    const source = readSource(file)
    for (const token of forbidden) {
      assert.equal(source.includes(token), false, `${file} must not contain ${token}`)
    }
  }
})

test("token-progress observation mapping is the only place that names the cursor provider id for snapshots", () => {
  const observation = readSource("progress/to-usage-observation.ts")
  assert.equal(observation.includes('cursorProviderId = "cursor"'), true)
  const store = readSource("persistence/json-progress-state-store.ts")
  assert.equal(store.includes('"cursor"'), false)
  assert.equal(store.includes("cursorProviderId"), false)
})
