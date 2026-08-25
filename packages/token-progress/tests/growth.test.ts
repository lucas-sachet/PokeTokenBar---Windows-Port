import assert from "node:assert/strict"
import { test } from "node:test"
import { graduationTotal, phaseThreshold, swiftRoundedToInt } from "../src/growth.js"

test("common 3-form phase thresholds match Swift 125M / 250M / 375M", () => {
  assert.equal(phaseThreshold("common", 3, 0), 125_000_000)
  assert.equal(phaseThreshold("common", 3, 1), 250_000_000)
  assert.equal(phaseThreshold("common", 3, 2), 375_000_000)
  assert.equal(
    phaseThreshold("common", 3, 0) + phaseThreshold("common", 3, 1) + phaseThreshold("common", 3, 2),
    graduationTotal("common")
  )
})

test("graduation totals match Swift rarity table", () => {
  assert.equal(graduationTotal("common"), 750_000_000)
  assert.equal(graduationTotal("uncommon"), 1_875_000_000)
  assert.equal(graduationTotal("rare"), 3_000_000_000)
  assert.equal(graduationTotal("legendary"), 6_000_000_000)
})

test("single-form common threshold is the full graduation total", () => {
  assert.equal(phaseThreshold("common", 1, 0), 750_000_000)
})

test("uncommon rare and legendary phase thresholds use the Swift formula", () => {
  assert.equal(phaseThreshold("uncommon", 3, 0), 312_500_000)
  assert.equal(phaseThreshold("rare", 3, 0), 500_000_000)
  assert.equal(phaseThreshold("legendary", 3, 0), 1_000_000_000)
  assert.equal(phaseThreshold("legendary", 1, 0), 6_000_000_000)
})

test("zero form count is treated as one form like Swift max(1, k)", () => {
  assert.equal(phaseThreshold("common", 0, 0), 750_000_000)
})

test("swiftRoundedToInt uses round-half-to-even", () => {
  assert.equal(swiftRoundedToInt(1.5), 2)
  assert.equal(swiftRoundedToInt(2.5), 2)
  assert.equal(swiftRoundedToInt(3.5), 4)
})
