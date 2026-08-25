import type { CompanionSnapshot } from "../progress/refresh-companion.js"

export const companionPollIntervalMs = 300_000

export interface CompanionPoll {
  stop: () => void
}

export interface StartCompanionPollOptions {
  refresh: () => Promise<CompanionSnapshot>
  onSnapshot: (snapshot: CompanionSnapshot) => void
  onError?: (error: unknown) => void
  intervalMs?: number
  schedule?: (tick: () => Promise<void>, intervalMs: number) => () => void
}

export function startCompanionPoll(options: StartCompanionPollOptions): CompanionPoll {
  const intervalMs = options.intervalMs ?? companionPollIntervalMs
  let inFlight = false

  async function tick(): Promise<void> {
    if (inFlight) return
    inFlight = true
    try {
      const snapshot = await options.refresh()
      options.onSnapshot(snapshot)
    } catch (error: unknown) {
      options.onError?.(error)
    } finally {
      inFlight = false
    }
  }

  const schedule =
    options.schedule ??
    ((callback, milliseconds) => {
      const timer = setInterval(() => {
        void callback()
      }, milliseconds)
      return () => clearInterval(timer)
    })

  const stop = schedule(tick, intervalMs)
  return { stop }
}
