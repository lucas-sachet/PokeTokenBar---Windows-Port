import assert from "node:assert/strict"
import { test } from "node:test"
import { fetchCursorUsageSnapshot } from "../src/index.js"
import type { UsageSnapshot } from "../src/index.js"

test("package public API exports fetchCursorUsageSnapshot as a function", () => {
  assert.equal(typeof fetchCursorUsageSnapshot, "function")
  const _typeCheck: (...args: never[]) => Promise<UsageSnapshot> = fetchCursorUsageSnapshot
  void _typeCheck
})
