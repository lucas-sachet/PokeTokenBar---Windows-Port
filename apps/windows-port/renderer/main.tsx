import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import CssBaseline from "@mui/material/CssBaseline"
import { ThemeProvider, createTheme } from "@mui/material/styles"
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
  if (window.pokeTokenBar?.refreshCompanion !== undefined) {
    return window.pokeTokenBar.refreshCompanion()
  }
  return demoSnapshot
}

declare global {
  interface Window {
    pokeTokenBar?: {
      refreshCompanion: () => Promise<CompanionSnapshot>
    }
  }
}

const rootElement = document.getElementById("root")
if (rootElement === null) throw new Error("root element is missing")

const snapshot = await loadSnapshot()
createRoot(rootElement).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <CompanionWindow model={presentCompanion(snapshot)} />
    </ThemeProvider>
  </StrictMode>
)
