import type { CompanionGrowthEvent } from "../progress/detect-companion-events.js"

export interface CompanionNotificationCopy {
  title: string
  body: string
}

function formatCatalogName(slug: string | null): string {
  if (slug == null || slug.length === 0) return "Pokémon"
  const firstLetter = slug.slice(0, 1)
  return firstLetter.toUpperCase() + slug.slice(1)
}

export function companionNotificationCopy(
  event: CompanionGrowthEvent,
  speciesName: (speciesId: number) => string | null
): CompanionNotificationCopy {
  const name = formatCatalogName(event.speciesId == null ? null : speciesName(event.speciesId))
  if (event.kind === "hatch" && event.shiny) {
    return {
      title: "✨ Shiny Pokémon!",
      body: `A shiny ${name} hatched! (1 in 64)`,
    }
  }
  if (event.kind === "hatch") {
    return {
      title: "🥚 Hatched!",
      body: `${name} hatched from the egg!`,
    }
  }
  if (event.kind === "evolve") {
    return {
      title: "✨ Evolved!",
      body: `Evolved into ${name}!`,
    }
  }
  return {
    title: "🎓 Graduated!",
    body: `${name} — saved to your Pokédex! A new egg has arrived.`,
  }
}
