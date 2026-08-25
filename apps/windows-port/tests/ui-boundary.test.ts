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
  for (const source of [...readRendererSources(), presenter, traySummary]) {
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
})
