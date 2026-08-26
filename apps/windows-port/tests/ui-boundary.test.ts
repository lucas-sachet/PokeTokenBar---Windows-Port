import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { test } from "node:test"
import { fileURLToPath } from "node:url"

const appRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..")
const rendererRoot = path.join(appRoot, "renderer")

function readRendererSources(): string[] {
  return fs
    .readdirSync(rendererRoot)
    .filter((name) => name.endsWith(".tsx") || name.endsWith(".ts"))
    .map((name) => fs.readFileSync(path.join(rendererRoot, name), "utf8"))
}

test("companion window does not recompute XP or hatch rules", () => {
  const forbidden = ["phaseThreshold", "applyGrowthUsage", "eggHatchThreshold", "rollHatch", "ItemTable"]
  const presenter = fs.readFileSync(path.join(appRoot, "src", "ui", "present-companion.ts"), "utf8")
  const traySummary = fs.readFileSync(path.join(appRoot, "src", "ui", "present-tray-summary.ts"), "utf8")
  const refreshStatus = fs.readFileSync(path.join(appRoot, "src", "ui", "present-refresh-status.ts"), "utf8")
  const companionSettings = fs.readFileSync(path.join(appRoot, "src", "ui", "companion-settings.ts"), "utf8")
  const overlayLayout = fs.readFileSync(path.join(appRoot, "src", "ui", "overlay-layout.ts"), "utf8")
  const compactCount = fs.readFileSync(path.join(appRoot, "src", "ui", "format-compact-count.ts"), "utf8")
  for (const source of [...readRendererSources(), presenter, traySummary, refreshStatus, companionSettings, overlayLayout, compactCount]) {
    for (const token of forbidden) {
      assert.equal(source.includes(token), false, `UI must not contain ${token}`)
    }
  }
})

test("companion window uses Tauri invoke instead of Electron", () => {
  const sources = readRendererSources().join("\n")
  assert.equal(sources.includes("electron"), false)
  assert.equal(sources.includes("ipcRenderer"), false)
  assert.equal(sources.includes("@tauri-apps/api/core"), true)
  assert.equal(sources.includes("refresh_companion"), true)
  assert.equal(sources.includes("set_overlay_size"), true)
  assert.equal(sources.includes("set_overlay_visible"), true)
  assert.equal(sources.includes("data-tauri-drag-region"), true)
  assert.equal(sources.includes("@tauri-apps/plugin-notification"), true)
  assert.equal(sources.includes("@tauri-apps/plugin-autostart"), true)
})

test("UI does not call the PokéAPI species JSON API", () => {
  const presenter = fs.readFileSync(path.join(appRoot, "src", "ui", "present-companion.ts"), "utf8")
  const spriteUrls = fs.readFileSync(path.join(appRoot, "src", "ui", "pokeapi-sprite-url.ts"), "utf8")
  const combined = [...readRendererSources(), presenter, spriteUrls].join("\n")
  assert.equal(combined.includes("pokeapi.co/api"), false)
  assert.equal(combined.includes("graphql.pokeapi.co"), false)
  assert.equal(combined.includes("node:fs"), false)
  assert.equal(combined.includes("load-catalog"), false)
})
