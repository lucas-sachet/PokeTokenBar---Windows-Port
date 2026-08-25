const pokeApiSpritesRoot =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon"

export function pokemonSpriteUrl(speciesId: number, shiny: boolean): string {
  if (shiny) return `${pokeApiSpritesRoot}/shiny/${speciesId}.png`
  return `${pokeApiSpritesRoot}/${speciesId}.png`
}

export function eggSpriteUrl(): string {
  return `${pokeApiSpritesRoot}/egg.png`
}
