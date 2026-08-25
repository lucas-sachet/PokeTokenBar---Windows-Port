import { isTauri } from "@tauri-apps/api/core"

export async function applyLaunchAtLogin(enabled: boolean): Promise<void> {
  if (!isTauri()) return
  const { disable, enable } = await import("@tauri-apps/plugin-autostart")
  if (enabled) {
    await enable()
    return
  }
  await disable()
}

export async function readLaunchAtLogin(): Promise<boolean | null> {
  if (!isTauri()) return null
  const { isEnabled } = await import("@tauri-apps/plugin-autostart")
  return isEnabled()
}
