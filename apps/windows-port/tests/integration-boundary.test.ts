import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { test } from "node:test"
import { fileURLToPath } from "node:url"

const sourceRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "src")

function readSource(relativePath: string): string {
  return fs.readFileSync(path.join(sourceRoot, relativePath), "utf8")
}

test("Windows Port usage layer does not mention Cursor storage or Connect internals", () => {
  const files = [
    "usage/usage-provider.ts",
    "usage/cursor-usage-service.ts",
    "fetch-cursor-usage-snapshot.ts",
    "main.ts",
    "validate-progress.ts",
    "index.ts",
  ]
  const forbidden = [
    "ItemTable",
    "cursorAuth/accessToken",
    "application/proto",
    "GetAggregatedUsageEvents",
    "api2.cursor.sh",
    "state.vscdb",
  ]
  for (const file of files) {
    const source = readSource(file)
    for (const token of forbidden) {
      assert.equal(source.includes(token), false, `${file} must not contain ${token}`)
    }
  }
})

test("composition root only imports the package public fetch function", () => {
  const source = readSource("usage/create-cursor-usage-reader.ts")
  assert.equal(source.includes("fetchCursorUsageSnapshot"), true)
  assert.equal(source.includes("WindowsCursorUsageAdapter"), false)
  assert.equal(source.includes("ItemTable"), false)
})
