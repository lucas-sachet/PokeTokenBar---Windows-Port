import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { test } from "node:test"
import { fileURLToPath } from "node:url"
import { classifyUsageRefreshError } from "../src/ui/classify-usage-refresh-error.js"
import {
  defaultCompanionSettings,
  loadCompanionSettings,
  parseCompanionSettings,
  saveCompanionSettings,
} from "../src/ui/companion-settings.js"
import { formatCompactCount, formatProgressPercentLabel } from "../src/ui/format-compact-count.js"
import {
  clampOverlaySpriteSize,
  defaultOverlaySpriteSize,
  overlayWindowSize,
} from "../src/ui/overlay-layout.js"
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
  assert.equal(parseCompanionSettings(JSON.stringify({ companionNotifications: false })).overlaySpriteSize, 80)
  assert.equal(parseCompanionSettings(JSON.stringify({ companionNotifications: false })).overlayVisible, false)
})

test("companion settings round-trip through storage", () => {
  const storage = new Map<string, string>()
  const adapter = {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => {
      storage.set(key, value)
    },
  }
  saveCompanionSettings(adapter, {
    companionNotifications: false,
    launchAtLogin: true,
    overlaySpriteSize: 96,
    overlayVisible: true,
  })
  assert.deepEqual(loadCompanionSettings(adapter), {
    companionNotifications: false,
    launchAtLogin: true,
    overlaySpriteSize: 96,
    overlayVisible: true,
  })
})

test("compact counts match Swift TokenFormatter examples", () => {
  assert.equal(formatCompactCount(987), "987")
  assert.equal(formatCompactCount(12_345), "12.3K")
  assert.equal(formatCompactCount(190_612_940), "190.6M")
  assert.equal(formatCompactCount(1_240_000_000), "1.24B")
  assert.equal(formatCompactCount(70_487_854), "70.5M")
})

test("progress percent labels drop extra float noise", () => {
  assert.equal(formatProgressPercentLabel(46), "46")
  assert.equal(formatProgressPercentLabel(43.6097168), "43.6")
})

test("overlay window grows with the sprite size setting", () => {
  assert.equal(clampOverlaySpriteSize(76), 80)
  assert.equal(clampOverlaySpriteSize(80), 80)
  assert.equal(clampOverlaySpriteSize(47), 48)
  assert.equal(clampOverlaySpriteSize(200), 192)
  assert.deepEqual(overlayWindowSize(80), { width: 312, height: 116 })
  assert.deepEqual(overlayWindowSize(192), { width: 424, height: 228 })
})

test("tauri overlay window matches the default overlay layout", () => {
  const appRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..")
  const config = JSON.parse(fs.readFileSync(path.join(appRoot, "src-tauri", "tauri.conf.json"), "utf8")) as {
    app: { windows: Array<{ label: string; width: number; height: number }> }
  }
  const overlay = config.app.windows.find((window) => window.label === "overlay")
  assert.deepEqual(
    overlay && { width: overlay.width, height: overlay.height },
    overlayWindowSize(defaultOverlaySpriteSize)
  )
})
