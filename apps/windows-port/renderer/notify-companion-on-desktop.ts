import { isTauri } from "@tauri-apps/api/core"
import type { CompanionNotificationCopy } from "../src/ui/companion-notification-copy.ts"

export async function notifyCompanionOnDesktop(copy: CompanionNotificationCopy): Promise<void> {
  if (!isTauri()) return
  const { isPermissionGranted, requestPermission, sendNotification } = await import(
    "@tauri-apps/plugin-notification"
  )
  let permissionGranted = await isPermissionGranted()
  if (!permissionGranted) {
    permissionGranted = (await requestPermission()) === "granted"
  }
  if (!permissionGranted) return
  sendNotification({ title: copy.title, body: copy.body })
}
