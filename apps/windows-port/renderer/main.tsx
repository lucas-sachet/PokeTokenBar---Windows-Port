import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import CssBaseline from "@mui/material/CssBaseline"
import Typography from "@mui/material/Typography"
import { ThemeProvider, createTheme } from "@mui/material/styles"
import { invoke, isTauri } from "@tauri-apps/api/core"
import { CompanionWindow } from "./CompanionWindow.tsx"
import { presentCompanion } from "../src/ui/present-companion.ts"
import type { CompanionSnapshot } from "../src/progress/refresh-companion.ts"
import { emptyCompanionGrowthState } from "@poketokenbar/token-progress"

const theme = createTheme({
  palette: { mode: "dark" },
})

const demoEggSnapshot: CompanionSnapshot = {
  progress: {
    totalTokens: 209_379_466,
    xp: 2_319_668,
    level: 0,
    currentLevelXp: 2_319_668,
    nextLevelXp: 5_000_000,
    progressPercent: 46,
    tokensToNext: 2_680_332,
  },
  growth: emptyCompanionGrowthState(),
}

const demoHatchedSnapshot: CompanionSnapshot = {
  progress: {
    totalTokens: 5_000_000,
    xp: 0,
    level: 1,
    currentLevelXp: 0,
    nextLevelXp: 125_000_000,
    progressPercent: 0,
    tokensToNext: 125_000_000,
  },
  growth: {
    usedSinceInstall: 5_000_000,
    eggUsage: 0,
    active: {
      rarity: "rare",
      totalForms: 3,
      stageIndex: 0,
      usedAtStage: 0,
      baseID: 1,
      pathIDs: [1],
      plannedPathIDs: [1, 2, 3],
    },
  },
}

const demoEvolvedSnapshot: CompanionSnapshot = {
  progress: {
    totalTokens: 10,
    xp: 40,
    level: 3,
    currentLevelXp: 40,
    nextLevelXp: 250_000_000,
    progressPercent: 0,
    tokensToNext: 249_999_960,
  },
  growth: {
    usedSinceInstall: 130_000_000,
    eggUsage: 0,
    active: {
      rarity: "common",
      totalForms: 3,
      stageIndex: 1,
      usedAtStage: 40,
      baseID: 10,
      pathIDs: [10, 11, 12],
      plannedPathIDs: [10, 11, 12],
    },
  },
}

function demoSnapshot(): CompanionSnapshot {
  const params = new URLSearchParams(window.location.search)
  if (params.get("evolved") === "1") return demoEvolvedSnapshot
  if (params.get("hatched") === "1") return demoHatchedSnapshot
  return demoEggSnapshot
}

async function loadSnapshot(): Promise<CompanionSnapshot> {
  if (!isTauri()) return demoSnapshot()
  return invoke<CompanionSnapshot>("refresh_companion")
}

const rootElement = document.getElementById("root")
if (rootElement === null) throw new Error("root element is missing")

async function startCompanionWindow(): Promise<void> {
  const snapshotResult = await loadSnapshot()
    .then((snapshot) => ({ kind: "ok" as const, snapshot }))
    .catch((error: unknown) => ({
      kind: "error" as const,
      message: error instanceof Error ? error.message : "companion refresh failed",
    }))

  createRoot(rootElement).render(
    <StrictMode>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {snapshotResult.kind === "ok" ? (
          <CompanionWindow model={presentCompanion(snapshotResult.snapshot)} />
        ) : (
          <Typography sx={{ p: 3 }} role="alert">
            {snapshotResult.message}
          </Typography>
        )}
      </ThemeProvider>
    </StrictMode>
  )
}

void startCompanionWindow()
