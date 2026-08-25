import { useState } from "react"
import Box from "@mui/material/Box"
import Typography from "@mui/material/Typography"

export interface CompanionSpriteProps {
  spriteUrl: string
  glyph: string
  label: string
  size: number
}

export function CompanionSprite(props: CompanionSpriteProps) {
  const [hasFailed, setHasFailed] = useState(false)
  if (props.spriteUrl.length === 0 || hasFailed) {
    return (
      <Typography aria-hidden="true" sx={{ fontSize: props.size, lineHeight: 1 }}>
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
      }}
    />
  )
}
