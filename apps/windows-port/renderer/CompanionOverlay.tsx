import Box from "@mui/material/Box"
import Typography from "@mui/material/Typography"
import { CompanionSprite } from "./CompanionSprite.tsx"
import type { CompanionWindowModel } from "../src/ui/present-companion.ts"
import { presentTraySummary } from "../src/ui/present-tray-summary.ts"

export interface CompanionOverlayProps {
  model: CompanionWindowModel
  statusMessage?: string | null
}

export function CompanionOverlay(props: CompanionOverlayProps) {
  const summary = presentTraySummary(props.model)
  return (
    <Box
      aria-label="tray overlay"
      sx={{
        width: 260,
        minHeight: 120,
        px: 2,
        py: 2,
        display: "flex",
        flexDirection: "column",
        gap: 1,
        bgcolor: "#1b1b1f",
        color: "#f5f5f5",
      }}
    >
      {props.statusMessage != null && props.statusMessage.length > 0 ? (
        <Typography variant="caption" color="warning" role="status">
          {props.statusMessage}
        </Typography>
      ) : null}
      <CompanionSprite
        key={props.model.spriteUrl}
        spriteUrl={props.model.spriteUrl}
        glyph={props.model.glyph}
        label={props.model.title}
        size={48}
      />
      <Typography variant="h6">{summary.headline}</Typography>
      {props.model.stageText.length > 0 ? (
        <Typography variant="body2" sx={{ opacity: 0.75 }}>
          {props.model.stageText}
        </Typography>
      ) : null}
      <Typography variant="body2" sx={{ opacity: 0.85 }}>
        {summary.detail}
      </Typography>
      <Typography variant="caption" sx={{ opacity: 0.7 }}>
        {props.model.progressPercent}%
      </Typography>
    </Box>
  )
}
