export const pokemonNatures = [
  "hardy",
  "lonely",
  "brave",
  "adamant",
  "naughty",
  "bold",
  "docile",
  "relaxed",
  "impish",
  "lax",
  "timid",
  "hasty",
  "serious",
  "jolly",
  "naive",
  "modest",
  "mild",
  "quiet",
  "bashful",
  "rash",
  "calm",
  "gentle",
  "sassy",
  "careful",
  "quirky",
] as const

export type PokemonNature = (typeof pokemonNatures)[number]

export function isPokemonNature(value: string): value is PokemonNature {
  return (pokemonNatures as readonly string[]).includes(value)
}
