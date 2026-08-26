export const overlaySpriteSizeMinimum = 48
export const overlaySpriteSizeMaximum = 192
export const overlaySpriteSizeStep = 8
export const defaultOverlaySpriteSize = 80

export function clampOverlaySpriteSize(value: number): number {
  if (!Number.isFinite(value)) return defaultOverlaySpriteSize
  const stepped = Math.round(value / overlaySpriteSizeStep) * overlaySpriteSizeStep
  return Math.min(overlaySpriteSizeMaximum, Math.max(overlaySpriteSizeMinimum, stepped))
}

export function overlayWindowSize(spriteSize: number): { width: number; height: number } {
  const size = clampOverlaySpriteSize(spriteSize)
  const paddingX = 12
  const paddingY = 10
  const gap = 12
  const textColumnWidth = 196
  const textColumnHeight = 72
  const windowChrome = 16
  return {
    width: paddingX * 2 + size + gap + textColumnWidth,
    height: paddingY * 2 + Math.max(size, textColumnHeight) + windowChrome,
  }
}
