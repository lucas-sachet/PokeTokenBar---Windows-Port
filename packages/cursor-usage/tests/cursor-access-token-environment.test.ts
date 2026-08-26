import assert from "node:assert/strict"
import { test } from "node:test"
import {
  cursorAccessTokenEnvironmentName,
  cursorAccessTokenFromEnvironment,
} from "../src/cursor/cursor-access-token-environment.js"

test("desktop host token env is used when set", () => {
  assert.equal(cursorAccessTokenEnvironmentName, "PTB_CURSOR_ACCESS_TOKEN")
  assert.equal(
    cursorAccessTokenFromEnvironment({ PTB_CURSOR_ACCESS_TOKEN: " fixture-token " }),
    "fixture-token"
  )
  assert.equal(cursorAccessTokenFromEnvironment({}), undefined)
  assert.equal(cursorAccessTokenFromEnvironment({ PTB_CURSOR_ACCESS_TOKEN: "   " }), undefined)
})
