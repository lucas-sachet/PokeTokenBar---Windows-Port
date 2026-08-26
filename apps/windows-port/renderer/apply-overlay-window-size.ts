import { invoke, isTauri } from "@tauri-apps/api/core"
import { overlayWindowSize } from "../src/ui/overlay-layout.ts"

export const overlaySpriteSizeEvent = "companion-overlay-sprite-size"

export async function applyOverlayWindowSize(spriteSize: number): Promise<void> {
  if (!isTauri()) return
  const size = overlayWindowSize(spriteSize)
  await invoke("set_overlay_size", {
    width: size.width,
    height: size.height,
    spriteSize,
  })
}

export async function readOverlaySpriteSize(): Promise<number | null> {
  if (!isTauri()) return null
  return invoke<number>("get_overlay_sprite_size")
}

export async function readOverlayVisible(): Promise<boolean | null> {
  if (!isTauri()) return null
  return invoke<boolean>("get_overlay_visible")
}

export async function setOverlayVisible(visible: boolean): Promise<void> {
  if (!isTauri()) return
  await invoke("set_overlay_visible", { visible })
}

export async function subscribeOverlaySpriteSize(
  onSpriteSize: (spriteSize: number) => void
): Promise<() => void> {
  if (!isTauri()) return () => undefined
  const { getCurrentWindow } = await import("@tauri-apps/api/window")
  const currentWindow = getCurrentWindow()
  if (currentWindow.label !== "overlay") return () => undefined
  return currentWindow.listen<number>(overlaySpriteSizeEvent, (event) => {
    if (typeof event.payload !== "number") return
    onSpriteSize(event.payload)
  })
}
