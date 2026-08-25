import assert from "node:assert/strict"
import { test } from "node:test"
import { detectCompanionEvents } from "../src/progress/detect-companion-events.js"
import { companionNotificationCopy } from "../src/ui/companion-notification-copy.js"
import { deliverCompanionNotifications } from "../src/ui/deliver-companion-notifications.js"
import type { CompanionGrowthState, MonState } from "@poketokenbar/token-progress"

function egg(): CompanionGrowthState {
  return { usedSinceInstall: 5_000_000, eggUsage: 5_000_000 }
}

function caterpie(stageIndex: number): MonState {
  return {
    rarity: "common",
    totalForms: 3,
    stageIndex,
    usedAtStage: 0,
    baseID: 10,
    pathIDs: [10, 11, 12].slice(0, stageIndex + 1),
    plannedPathIDs: [10, 11, 12],
  }
}

test("detects hatch when an egg becomes a companion", () => {
  const events = detectCompanionEvents(egg(), {
    usedSinceInstall: 5_000_000,
    eggUsage: 0,
    active: caterpie(0),
  })
  assert.deepEqual(events, [{ kind: "hatch", speciesId: 10, shiny: false }])
})

test("detects evolve from MonState.stageIndex only", () => {
  const events = detectCompanionEvents(
    { usedSinceInstall: 10, eggUsage: 0, active: caterpie(0) },
    { usedSinceInstall: 10, eggUsage: 0, active: caterpie(1) }
  )
  assert.deepEqual(events, [{ kind: "evolve", speciesId: 11, shiny: false }])
})

test("detects graduate when the companion becomes an egg", () => {
  const events = detectCompanionEvents(
    { usedSinceInstall: 10, eggUsage: 0, active: caterpie(2) },
    { usedSinceInstall: 10, eggUsage: 0, active: null }
  )
  assert.deepEqual(events, [{ kind: "graduate", speciesId: 12, shiny: false }])
})

test("unchanged growth does not notify", () => {
  const growth = { usedSinceInstall: 10, eggUsage: 0, active: caterpie(0) }
  assert.deepEqual(detectCompanionEvents(growth, growth), [])
})

test("detects a shiny hatch from MonState.shiny", () => {
  const shinyCaterpie = { ...caterpie(0), shiny: true }
  const events = detectCompanionEvents(egg(), {
    usedSinceInstall: 5_000_000,
    eggUsage: 0,
    active: shinyCaterpie,
  })
  assert.deepEqual(events, [{ kind: "hatch", speciesId: 10, shiny: true }])
})

test("deliverCompanionNotifications sends one toast per event", async () => {
  const copies: Array<{ title: string; body: string }> = []
  await deliverCompanionNotifications({
    events: [
      { kind: "hatch", speciesId: 10, shiny: false },
      { kind: "evolve", speciesId: 11, shiny: false },
    ],
    speciesName: (speciesId) => (speciesId === 10 ? "caterpie" : "metapod"),
    notify: (copy) => {
      copies.push(copy)
    },
  })
  assert.equal(copies.length, 2)
  assert.equal(copies[0]?.title, "🥚 Hatched!")
  assert.equal(copies[1]?.title, "✨ Evolved!")
})

test("notification copy matches Swift English hatch evolve graduate lines", () => {
  const names = new Map([
    [10, "caterpie"],
    [11, "metapod"],
    [12, "butterfree"],
  ])
  const speciesName = (id: number) => names.get(id) ?? null
  assert.deepEqual(companionNotificationCopy({ kind: "hatch", speciesId: 10, shiny: false }, speciesName), {
    title: "🥚 Hatched!",
    body: "Caterpie hatched from the egg!",
  })
  assert.deepEqual(companionNotificationCopy({ kind: "hatch", speciesId: 10, shiny: true }, speciesName), {
    title: "✨ Shiny Pokémon!",
    body: "A shiny Caterpie hatched! (1 in 64)",
  })
  assert.deepEqual(companionNotificationCopy({ kind: "evolve", speciesId: 11, shiny: false }, speciesName), {
    title: "✨ Evolved!",
    body: "Evolved into Metapod!",
  })
  assert.deepEqual(companionNotificationCopy({ kind: "graduate", speciesId: 12, shiny: false }, speciesName), {
    title: "🎓 Graduated!",
    body: "Butterfree — saved to your Pokédex! A new egg has arrived.",
  })
})
