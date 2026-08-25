import assert from "node:assert/strict"
import { test } from "node:test"
import { eggSpriteUrl, pokemonSpriteUrl } from "../src/ui/pokeapi-sprite-url.js"

test("sprite URLs match the PokeAPI sprites repo the Swift app uses", () => {
  assert.equal(
    pokemonSpriteUrl(25, false),
    "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/25.png"
  )
  assert.equal(
    pokemonSpriteUrl(25, true),
    "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/shiny/25.png"
  )
  assert.equal(
    eggSpriteUrl(),
    "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/egg.png"
  )
})
