import { useEffect, useState } from "react"
import Typography from "@mui/material/Typography"
import { CompanionOverlay } from "./CompanionOverlay.tsx"
import { CompanionWindow } from "./CompanionWindow.tsx"
import { presentCompanion } from "../src/ui/present-companion.ts"
import { lookupCompanionSpeciesName } from "./lookup-companion-species-name.ts"
import { notifyCompanionOnDesktop } from "./notify-companion-on-desktop.ts"
import { startCompanionPoll } from "../src/ui/start-companion-poll.ts"
import { deliverCompanionNotifications } from "../src/ui/deliver-companion-notifications.ts"
import type { CompanionSnapshot } from "../src/progress/refresh-companion.ts"
import type { CompanionWindowModel } from "../src/ui/present-companion.ts"

export interface CompanionAppProps {
  loadSnapshot: () => Promise<CompanionSnapshot>
  surface: "detail" | "overlay"
  enablePoll: boolean
}

export function CompanionApp(props: CompanionAppProps) {
  const [model, setModel] = useState<CompanionWindowModel | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    function presentSnapshot(snapshot: CompanionSnapshot): void {
      if (cancelled) return
      setErrorMessage(null)
      setModel(presentCompanion(snapshot, { speciesName: lookupCompanionSpeciesName }))
      if (!props.enablePoll) return
      void deliverCompanionNotifications({
        events: snapshot.events ?? [],
        speciesName: lookupCompanionSpeciesName,
        notify: notifyCompanionOnDesktop,
      })
    }

    void props.loadSnapshot().then(presentSnapshot).catch((error: unknown) => {
      if (cancelled) return
      setErrorMessage(error instanceof Error ? error.message : "companion refresh failed")
    })

    const poll = props.enablePoll
      ? startCompanionPoll({
          refresh: props.loadSnapshot,
          onSnapshot: presentSnapshot,
        })
      : { stop: () => undefined }

    function reloadOnFocus(): void {
      void props.loadSnapshot().then(presentSnapshot).catch(() => undefined)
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
  if (props.surface === "overlay") return <CompanionOverlay model={model} />
  return <CompanionWindow model={model} />
}
