import { createJsonProgressStateStore } from "./persistence/json-progress-state-store.js"
import { resolveProgressStateFilePath } from "./persistence/windows-progress-state-path.js"
import { fetchCursorUsageSnapshot } from "./fetch-cursor-usage-snapshot.js"
import { runProgressValidationRound } from "./progress/run-progress-validation-round.js"
import { validationHatchLine } from "./progress/validation-hatch-line.js"
import type { ProgressState } from "./persistence/progress-state.js"

function printGrowth(label: string, state: ProgressState | null): void {
  console.log(label)
  if (state === null) {
    console.log("  (no file)")
    return
  }
  console.log(
    JSON.stringify(
      {
        ledger: state.ledger,
        growth: state.growth,
      },
      null,
      2
    )
  )
}

const filePath = resolveProgressStateFilePath()
console.log("progress-state:", filePath)
console.log("hatchLine:", validationHatchLine)
console.log("Note: the first observation seeds the ledger (delta 0). 110M billed tokens do not become XP.")
console.log("Hatch needs 5M of usage claimed after that baseline. Evolution needs further claimed usage.")

const snapshot = await fetchCursorUsageSnapshot()
console.log("Cursor snapshot:", {
  periodKey: snapshot.periodStart.toISOString(),
  totalTokens: snapshot.totalTokens,
})

const firstStore = createJsonProgressStateStore(filePath)
const first = await runProgressValidationRound(snapshot, firstStore)
printGrowth("after first refresh", first.after)
console.log("TokenProgress", first.progress)
console.log("lifetimeDelta", first.lifetimeDelta)

const recoveredStore = createJsonProgressStateStore(filePath)
const recovered = await recoveredStore.load()
printGrowth("after simulated process restart", recovered)
console.log(
  "restart recovered MonState:",
  JSON.stringify(recovered?.growth.active ?? null)
)

const second = await runProgressValidationRound(snapshot, recoveredStore)
printGrowth("after second refresh with the same snapshot", second.after)
console.log("TokenProgress", second.progress)
console.log("lifetimeDelta", second.lifetimeDelta)

if (second.lifetimeDelta !== 0) {
  throw new Error("same snapshot credited XP twice after restart")
}
if (JSON.stringify(recovered?.growth) !== JSON.stringify(second.after?.growth)) {
  throw new Error("same snapshot changed growth after restart")
}

console.log("OK: restart restored state and the same Cursor snapshot did not duplicate tokens.")
console.log("Run this command again after more Cursor usage to claim delta, hatch, and evolve.")
