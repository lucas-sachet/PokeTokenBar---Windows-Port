import assert from "node:assert/strict"
import { test } from "node:test"
import { isPokemonNature, pokemonNatures } from "../src/natures.js"

test("Swift nature table has 25 unique identities", () => {
  assert.equal(pokemonNatures.length, 25)
  assert.equal(new Set(pokemonNatures).size, 25)
  assert.equal(pokemonNatures[0], "hardy")
  assert.equal(pokemonNatures[24], "quirky")
  assert.equal(isPokemonNature("jolly"), true)
  assert.equal(isPokemonNature("mythical"), false)
})
