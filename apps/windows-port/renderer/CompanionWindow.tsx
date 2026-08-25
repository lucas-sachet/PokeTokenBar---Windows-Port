import Box from "@mui/material/Box"
import LinearProgress from "@mui/material/LinearProgress"
import Typography from "@mui/material/Typography"
import { CompanionSprite } from "./CompanionSprite.tsx"
import type { CompanionWindowModel } from "../src/ui/present-companion.ts"

export interface CompanionWindowProps {
  model: CompanionWindowModel
  statusMessage?: string | null
  celebration?: "hatch" | "evolve" | "graduate" | null
}

export function CompanionWindow(props: CompanionWindowProps) {
  return (
    <Box
      aria-label={props.model.isEgg ? "egg" : "hatched companion"}
      sx={{
        width: 320,
        minHeight: 420,
        px: 3,
        py: 4,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 2,
        bgcolor: "#1b1b1f",
        color: "#f5f5f5",
      }}
    >
      {props.statusMessage != null && props.statusMessage.length > 0 ? (
        <Typography variant="body2" color="warning" role="status" sx={{ textAlign: "center" }}>
          {props.statusMessage}
        </Typography>
      ) : null}
      <CompanionSprite
        key={props.model.spriteUrl}
        spriteUrl={props.model.spriteUrl}
        glyph={props.model.glyph}
        label={props.model.title}
        size={96}
        celebration={props.celebration}
      />
      <Typography variant="h5" component="h1" sx={{ letterSpacing: 4, fontWeight: 700 }}>
        {props.model.title}
      </Typography>
      {props.model.stageText.length > 0 ? (
        <Typography variant="body2" sx={{ letterSpacing: 2, opacity: 0.75 }}>
          {props.model.stageText}
        </Typography>
      ) : null}
      <Box sx={{ width: "100%", mt: 2 }}>
        <LinearProgress
          variant="determinate"
          value={props.model.progressPercent}
          aria-label={`progress ${props.model.progressPercent} percent`}
          sx={{ height: 12, borderRadius: 1 }}
        />
        <Typography variant="body2" sx={{ mt: 1, textAlign: "center", opacity: 0.8 }}>
          {props.model.progressPercent}%
        </Typography>
      </Box>
      <Typography variant="h6">{props.model.xpText}</Typography>
      <Typography variant="body1" sx={{ opacity: 0.85 }}>
        {props.model.remainingText}
      </Typography>
      <Typography variant="body2" sx={{ mt: "auto", opacity: 0.7 }}>
        {props.model.tokensText}
      </Typography>
    </Box>
  )
}
