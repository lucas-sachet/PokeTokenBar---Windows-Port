import assert from "node:assert/strict"
import { test } from "node:test"
import { rarityFrom } from "../src/rarity.js"

test("capture_rate 255 is common", () => {
  assert.equal(rarityFrom(255, false, false), "common")
})

test("capture_rate 100 is uncommon", () => {
  assert.equal(rarityFrom(100, false, false), "uncommon")
})

test("capture_rate 30 is rare", () => {
  assert.equal(rarityFrom(30, false, false), "rare")
})

test("capture_rate 45 is rare like Swift rare ceiling", () => {
  assert.equal(rarityFrom(45, false, false), "rare")
})

test("legendary flag wins even when capture_rate looks common", () => {
  assert.equal(rarityFrom(255, true, false), "legendary")
})

test("mythical flag is legendary", () => {
  assert.equal(rarityFrom(3, false, true), "legendary")
})
