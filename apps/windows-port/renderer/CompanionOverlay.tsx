import { useEffect, useState } from "react"
import Box from "@mui/material/Box"
import LinearProgress from "@mui/material/LinearProgress"
import Typography from "@mui/material/Typography"
import { CompanionSprite } from "./CompanionSprite.tsx"
import {
  applyOverlayWindowSize,
  readOverlaySpriteSize,
  setOverlayVisible,
  subscribeOverlaySpriteSize,
} from "./apply-overlay-window-size.ts"
import type { CompanionWindowModel } from "../src/ui/present-companion.ts"
import { presentTraySummary } from "../src/ui/present-tray-summary.ts"
import { loadCompanionSettings } from "../src/ui/companion-settings.ts"
import { clampOverlaySpriteSize, defaultOverlaySpriteSize } from "../src/ui/overlay-layout.ts"

export interface CompanionOverlayProps {
  model: CompanionWindowModel
  statusMessage?: string | null
}

export function CompanionOverlay(props: CompanionOverlayProps) {
  const summary = presentTraySummary(props.model)
  const [spriteSize, setSpriteSize] = useState(defaultOverlaySpriteSize)

  useEffect(() => {
    function applySize(nextSize: number): void {
      const size = clampOverlaySpriteSize(nextSize)
      setSpriteSize(size)
      void applyOverlayWindowSize(size)
    }
    void readOverlaySpriteSize().then((saved) => {
      applySize(saved ?? loadCompanionSettings(window.localStorage).overlaySpriteSize)
    })
    let unsubscribeEvent: (() => void) | undefined
    void subscribeOverlaySpriteSize((nextSize) => {
      setSpriteSize(clampOverlaySpriteSize(nextSize))
    }).then((unsubscribe) => {
      unsubscribeEvent = unsubscribe
    })
    return () => {
      unsubscribeEvent?.()
    }
  }, [])

  return (
    <Box
      aria-label="companion overlay"
      data-tauri-drag-region=""
      sx={{
        boxSizing: "border-box",
        width: "100%",
        height: "100%",
        overflow: "hidden",
        px: 1.5,
        py: "10px",
        display: "flex",
        flexDirection: "row",
        alignItems: "center",
        gap: 1.5,
        bgcolor: "#1b1b1f",
        color: "#f5f5f5",
        userSelect: "none",
        cursor: "grab",
        position: "relative",
      }}
    >
      <Box
        component="button"
        type="button"
        aria-label="Hide companion"
        data-tauri-drag-region="false"
        onClick={() => {
          void setOverlayVisible(false)
        }}
        sx={{
          position: "absolute",
          top: 4,
          right: 4,
          width: 22,
          height: 22,
          border: 0,
          borderRadius: 1,
          bgcolor: "transparent",
          color: "#f5f5f5",
          opacity: 0.7,
          cursor: "pointer",
          lineHeight: 1,
          fontSize: 16,
          p: 0,
        }}
      >
        ×
      </Box>
      <Box
        sx={{
          width: spriteSize,
          height: spriteSize,
          flexShrink: 0,
          overflow: "hidden",
          borderRadius: 1.5,
          bgcolor: "rgba(255,255,255,0.06)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <CompanionSprite
          key={props.model.spriteUrl}
          spriteUrl={props.model.spriteUrl}
          glyph={props.model.glyph}
          label={props.model.title}
          size={spriteSize}
          enableBob={false}
        />
      </Box>
      <Box sx={{ minWidth: 0, flex: 1, display: "flex", flexDirection: "column", gap: 0.25 }}>
        {props.statusMessage != null && props.statusMessage.length > 0 ? (
          <Typography component="div" variant="caption" color="warning" role="status" noWrap sx={{ m: 0 }}>
            {props.statusMessage}
          </Typography>
        ) : null}
        <Typography component="div" variant="body2" sx={{ m: 0, fontWeight: 700, lineHeight: 1.2 }} noWrap>
          {summary.headline}
        </Typography>
        {props.model.stageText.length > 0 ? (
          <Typography component="div" variant="caption" sx={{ m: 0, opacity: 0.75, lineHeight: 1.2 }} noWrap>
            {props.model.stageText}
          </Typography>
        ) : null}
        <LinearProgress
          variant="determinate"
          value={Math.min(100, Math.max(0, props.model.progressPercent))}
          aria-label={`progress ${props.model.progressPercentLabel} percent`}
          sx={{
            height: 4,
            borderRadius: 1,
            mt: 0.25,
            flexShrink: 0,
            bgcolor: "rgba(255,255,255,0.12)",
            "& .MuiLinearProgress-bar": { bgcolor: "#ff9800" },
          }}
        />
        <Typography component="div" variant="caption" sx={{ m: 0, opacity: 0.7, lineHeight: 1.2 }} noWrap>
          {props.model.compactRemainingText}
        </Typography>
      </Box>
    </Box>
  )
}
