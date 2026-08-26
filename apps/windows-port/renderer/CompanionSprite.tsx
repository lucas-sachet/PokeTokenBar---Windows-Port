import { useState } from "react"
import Box from "@mui/material/Box"
import Typography from "@mui/material/Typography"

export type CompanionCelebration = "hatch" | "evolve" | "graduate"

export interface CompanionSpriteProps {
  spriteUrl: string
  glyph: string
  label: string
  size: number
  celebration?: CompanionCelebration | null
  enableBob?: boolean
}

export function CompanionSprite(props: CompanionSpriteProps) {
  const [hasFailed, setHasFailed] = useState(false)
  const shouldShowGlyph = props.spriteUrl.length === 0 || hasFailed
  const isCelebrating = props.celebration != null
  const enableBob = props.enableBob !== false
  const motionSx = {
    "@keyframes companionBob": {
      "0%, 100%": { transform: "translateY(0)" },
      "50%": { transform: "translateY(-4px)" },
    },
    "@keyframes companionCelebrate": {
      "0%": { transform: "scale(1)" },
      "35%": { transform: "scale(1.18)" },
      "100%": { transform: "scale(1)" },
    },
    animation: isCelebrating
      ? "companionCelebrate 0.7s ease-out, companionBob 1.6s ease-in-out 0.7s infinite"
      : enableBob
        ? "companionBob 1.6s ease-in-out infinite"
        : "none",
    filter: isCelebrating ? "drop-shadow(0 0 10px #ffd54f)" : "none",
  }

  if (shouldShowGlyph) {
    return (
      <Typography
        aria-hidden="true"
        sx={{ fontSize: props.size, lineHeight: 1, ...motionSx }}
      >
        {props.glyph}
      </Typography>
    )
  }
  return (
    <Box
      component="img"
      src={props.spriteUrl}
      alt={props.label}
      onError={() => setHasFailed(true)}
      sx={{
        width: props.size,
        height: props.size,
        objectFit: "contain",
        imageRendering: "pixelated",
        ...motionSx,
      }}
    />
  )
}
