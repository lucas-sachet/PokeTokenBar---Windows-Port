import { createProductionCompanionRefresh } from "./progress/create-production-companion-refresh.js"

const refreshCompanion = createProductionCompanionRefresh()
const companion = await refreshCompanion()
console.log(
  JSON.stringify(
    {
      progress: companion.progress,
      growth: companion.growth,
      events: companion.events ?? [],
    },
    null,
    2
  )
)
