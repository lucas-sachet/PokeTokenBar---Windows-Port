import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { DatabaseSync } from "node:sqlite"
import { test } from "node:test"
import { readCursorAccessTokenFromItemTable } from "../src/cursor/windows-auth-store.js"
import { defaultCursorStateDatabasePath } from "../src/cursor/windows-paths.js"
import { AuthMissingError } from "../src/errors.js"

const fixtureToken = "fixture-access-token-not-real"

function createItemTableDatabase(value: string | undefined): string {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "cursor-usage-auth-"))
  const databasePath = path.join(directory, "state.vscdb")
  const database = new DatabaseSync(databasePath)
  database.exec("CREATE TABLE ItemTable (key TEXT PRIMARY KEY, value BLOB)")
  if (value !== undefined) {
    database.prepare("INSERT INTO ItemTable (key, value) VALUES (?, ?)").run(
      "cursorAuth/accessToken",
      value
    )
  }
  database.close()
  return databasePath
}

test("Windows path joins APPDATA to Cursor globalStorage state.vscdb", () => {
  const located = defaultCursorStateDatabasePath("D:\\FakeAppData")
  assert.equal(
    located,
    path.join("D:\\FakeAppData", "Cursor", "User", "globalStorage", "state.vscdb")
  )
})

test("auth store reads ItemTable cursorAuth/accessToken in read-only mode", () => {
  const databasePath = createItemTableDatabase(fixtureToken)
  const token = readCursorAccessTokenFromItemTable(databasePath)
  assert.equal(token.length, fixtureToken.length)
  assert.equal(token, fixtureToken)
})

test("auth store throws AuthMissingError when the token key is absent", () => {
  const databasePath = createItemTableDatabase(undefined)
  assert.throws(() => readCursorAccessTokenFromItemTable(databasePath), AuthMissingError)
})

test("auth store throws AuthMissingError when the token value is empty", () => {
  const databasePath = createItemTableDatabase("")
  assert.throws(() => readCursorAccessTokenFromItemTable(databasePath), AuthMissingError)
})
