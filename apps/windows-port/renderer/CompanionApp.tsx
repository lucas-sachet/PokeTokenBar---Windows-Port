import { useEffect, useState } from "react"
import Typography from "@mui/material/Typography"
import { CompanionOverlay } from "./CompanionOverlay.tsx"
import { CompanionWindow } from "./CompanionWindow.tsx"
import { presentCompanion } from "../src/ui/present-companion.ts"
import { lookupCompanionSpeciesName } from "./lookup-companion-species-name.ts"
import { notifyCompanionOnDesktop } from "./notify-companion-on-desktop.ts"
import { startCompanionPoll } from "../src/ui/start-companion-poll.ts"
import { deliverCompanionNotifications } from "../src/ui/deliver-companion-notifications.ts"
import { classifyUsageRefreshError } from "../src/ui/classify-usage-refresh-error.ts"
import { presentRefreshStatus } from "../src/ui/present-refresh-status.ts"
import { loadCompanionSettings } from "../src/ui/companion-settings.ts"
import type { CompanionSnapshot } from "../src/progress/refresh-companion.ts"
import type { CompanionWindowModel } from "../src/ui/present-companion.ts"
import type { CompanionCelebration } from "./CompanionSprite.tsx"

export interface CompanionAppProps {
  loadSnapshot: () => Promise<CompanionSnapshot>
  surface: "detail" | "overlay"
  enablePoll: boolean
}

function celebrationFromSnapshot(snapshot: CompanionSnapshot): CompanionCelebration | null {
  const kind = snapshot.events?.[0]?.kind
  if (kind === "hatch" || kind === "evolve" || kind === "graduate") return kind
  return null
}

export function CompanionApp(props: CompanionAppProps) {
  const [model, setModel] = useState<CompanionWindowModel | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [celebration, setCelebration] = useState<CompanionCelebration | null>(null)

  useEffect(() => {
    let cancelled = false

    function presentSnapshot(snapshot: CompanionSnapshot): void {
      if (cancelled) return
      setErrorMessage(null)
      setModel(presentCompanion(snapshot, { speciesName: lookupCompanionSpeciesName }))
      setCelebration(celebrationFromSnapshot(snapshot))
      if (!props.enablePoll) return
      const settings = loadCompanionSettings(window.localStorage)
      if (!settings.companionNotifications) return
      void deliverCompanionNotifications({
        events: snapshot.events ?? [],
        speciesName: lookupCompanionSpeciesName,
        notify: notifyCompanionOnDesktop,
      })
    }

    function presentFailure(error: unknown, hasSavedProgress: boolean): void {
      if (cancelled) return
      setErrorMessage(
        presentRefreshStatus({
          kind: classifyUsageRefreshError(error),
          hasSavedProgress,
        })
      )
    }

    void props.loadSnapshot().then(presentSnapshot).catch((error: unknown) => {
      presentFailure(error, false)
    })

    const poll = props.enablePoll
      ? startCompanionPoll({
          refresh: props.loadSnapshot,
          onSnapshot: presentSnapshot,
          onError: (error) => presentFailure(error, true),
        })
      : { stop: () => undefined }

    function reloadOnFocus(): void {
      void props.loadSnapshot().then(presentSnapshot).catch((error: unknown) => {
        presentFailure(error, true)
      })
    }
    if (props.surface === "overlay") {
      window.addEventListener("focus", reloadOnFocus)
    }

    return () => {
      cancelled = true
      poll.stop()
      window.removeEventListener("focus", reloadOnFocus)
    }
  }, [props.enablePoll, props.loadSnapshot, props.surface])

  if (errorMessage !== null && model === null) {
    return (
      <Typography sx={{ p: 3 }} role="alert">
        {errorMessage}
      </Typography>
    )
  }

  if (model === null) return null
  if (props.surface === "overlay") {
    return <CompanionOverlay model={model} statusMessage={errorMessage} />
  }
  return (
    <CompanionWindow model={model} statusMessage={errorMessage} celebration={celebration} />
  )
}
