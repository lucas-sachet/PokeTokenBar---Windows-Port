import assert from "node:assert/strict"
import { test } from "node:test"
import { cryptographicHatchInteger } from "../src/index.js"

test("cryptographic hatch integer stays in [0, exclusiveMax)", () => {
  assert.equal(cryptographicHatchInteger(0), 0)
  assert.equal(cryptographicHatchInteger(-4), 0)
  assert.equal(cryptographicHatchInteger(1), 0)
  const exclusiveMax = 10
  for (let drawCount = 0; drawCount < 200; drawCount += 1) {
    const draw = cryptographicHatchInteger(exclusiveMax)
    assert.ok(draw >= 0 && draw < exclusiveMax)
    assert.equal(Number.isInteger(draw), true)
  }
})
