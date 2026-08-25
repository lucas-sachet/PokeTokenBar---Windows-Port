import assert from "node:assert/strict"
import { test } from "node:test"
import { classifyUsageRefreshError } from "../src/ui/classify-usage-refresh-error.js"
import {
  defaultCompanionSettings,
  loadCompanionSettings,
  parseCompanionSettings,
  saveCompanionSettings,
} from "../src/ui/companion-settings.js"
import { presentRefreshStatus } from "../src/ui/present-refresh-status.js"

test("classifies DNS and network failures as offline", () => {
  assert.equal(classifyUsageRefreshError(new Error("getaddrinfo ENOTFOUND")), "offline")
  assert.equal(classifyUsageRefreshError(new Error("Failed to fetch")), "offline")
  assert.equal(classifyUsageRefreshError(new Error("sqlite is locked")), "error")
})

test("refresh status copy keeps last progress when a later poll fails", () => {
  assert.equal(
    presentRefreshStatus({ kind: "offline", hasSavedProgress: true }),
    "Usage is offline. Last saved progress is still shown."
  )
  assert.equal(
    presentRefreshStatus({ kind: "error", hasSavedProgress: true }),
    "Could not refresh usage. Last saved progress is still shown."
  )
  assert.equal(
    presentRefreshStatus({ kind: "offline", hasSavedProgress: false }),
    "Usage is offline. Progress will appear when Cursor is reachable."
  )
  assert.equal(
    presentRefreshStatus({ kind: "error", hasSavedProgress: false }),
    "Companion refresh failed."
  )
})

test("companion settings default to notifications on and launch at login off", () => {
  assert.deepEqual(parseCompanionSettings(null), defaultCompanionSettings)
  assert.deepEqual(parseCompanionSettings("{"), defaultCompanionSettings)
  assert.equal(parseCompanionSettings(JSON.stringify({ companionNotifications: false })).companionNotifications, false)
})

test("companion settings round-trip through storage", () => {
  const storage = new Map<string, string>()
  const adapter = {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => {
      storage.set(key, value)
    },
  }
  saveCompanionSettings(adapter, { companionNotifications: false, launchAtLogin: true })
  assert.deepEqual(loadCompanionSettings(adapter), {
    companionNotifications: false,
    launchAtLogin: true,
  })
})
