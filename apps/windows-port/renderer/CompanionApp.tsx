import { useEffect, useState } from "react"
import Typography from "@mui/material/Typography"
import { CompanionWindow } from "./CompanionWindow.tsx"
import { presentCompanion } from "../src/ui/present-companion.ts"
import { startCompanionPoll } from "../src/ui/start-companion-poll.ts"
import type { CompanionSnapshot } from "../src/progress/refresh-companion.ts"
import type { CompanionWindowModel } from "../src/ui/present-companion.ts"

export interface CompanionAppProps {
  loadSnapshot: () => Promise<CompanionSnapshot>
}

export function CompanionApp(props: CompanionAppProps) {
  const [model, setModel] = useState<CompanionWindowModel | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    void props
      .loadSnapshot()
      .then((snapshot) => {
        if (cancelled) return
        setErrorMessage(null)
        setModel(presentCompanion(snapshot))
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setErrorMessage(error instanceof Error ? error.message : "companion refresh failed")
      })

    const poll = startCompanionPoll({
      refresh: props.loadSnapshot,
      onSnapshot: (snapshot) => {
        if (cancelled) return
        setModel(presentCompanion(snapshot))
      },
    })

    return () => {
      cancelled = true
      poll.stop()
    }
  }, [props.loadSnapshot])

  if (errorMessage !== null && model === null) {
    return (
      <Typography sx={{ p: 3 }} role="alert">
        {errorMessage}
      </Typography>
    )
  }

  if (model === null) return null
  return <CompanionWindow model={model} />
}
