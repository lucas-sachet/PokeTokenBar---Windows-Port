import type { CompanionGrowthEvent } from "../progress/detect-companion-events.js"
import { companionNotificationCopy, type CompanionNotificationCopy } from "./companion-notification-copy.js"

export interface DeliverCompanionNotificationsOptions {
  events: CompanionGrowthEvent[]
  speciesName: (speciesId: number) => string | null
  notify?: (copy: CompanionNotificationCopy) => Promise<void> | void
}

export async function deliverCompanionNotifications(
  options: DeliverCompanionNotificationsOptions
): Promise<void> {
  if (options.notify == null) return
  for (const event of options.events) {
    await options.notify(companionNotificationCopy(event, options.speciesName))
  }
}
