import { clampOverlaySpriteSize, defaultOverlaySpriteSize } from "./overlay-layout.js"

export interface CompanionSettings {
  companionNotifications: boolean
  launchAtLogin: boolean
  overlaySpriteSize: number
  overlayVisible: boolean
}

export const companionSettingsStorageKey = "poketokenbar.companion-settings"
export const companionSettingsBroadcastName = "poketokenbar.companion-settings"

export const defaultCompanionSettings: CompanionSettings = {
  companionNotifications: true,
  launchAtLogin: false,
  overlaySpriteSize: 80,
  overlayVisible: false,
}

export function parseCompanionSettings(raw: string | null): CompanionSettings {
  if (raw == null || raw.length === 0) return { ...defaultCompanionSettings }
  try {
    const parsed: unknown = JSON.parse(raw)
    if (parsed == null || typeof parsed !== "object") return { ...defaultCompanionSettings }
    const record = parsed as Record<string, unknown>
    return {
      companionNotifications:
        typeof record.companionNotifications === "boolean"
          ? record.companionNotifications
          : defaultCompanionSettings.companionNotifications,
      launchAtLogin:
        typeof record.launchAtLogin === "boolean"
          ? record.launchAtLogin
          : defaultCompanionSettings.launchAtLogin,
      overlaySpriteSize:
        typeof record.overlaySpriteSize === "number"
          ? clampOverlaySpriteSize(record.overlaySpriteSize)
          : defaultOverlaySpriteSize,
      overlayVisible:
        typeof record.overlayVisible === "boolean"
          ? record.overlayVisible
          : defaultCompanionSettings.overlayVisible,
    }
  } catch {
    return { ...defaultCompanionSettings }
  }
}

export function loadCompanionSettings(storage: Pick<Storage, "getItem">): CompanionSettings {
  return parseCompanionSettings(storage.getItem(companionSettingsStorageKey))
}

export function saveCompanionSettings(
  storage: Pick<Storage, "setItem">,
  settings: CompanionSettings
): void {
  storage.setItem(companionSettingsStorageKey, JSON.stringify(settings))
  if (typeof BroadcastChannel === "undefined") return
  const channel = new BroadcastChannel(companionSettingsBroadcastName)
  channel.postMessage(settings)
  channel.close()
}
