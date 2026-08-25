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

const demoSnapshot: CompanionSnapshot = {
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

async function loadSnapshot(): Promise<CompanionSnapshot> {
  if (!isTauri()) return demoSnapshot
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
