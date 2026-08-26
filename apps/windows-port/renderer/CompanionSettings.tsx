import { useEffect, useState } from "react"
import Box from "@mui/material/Box"
import FormControlLabel from "@mui/material/FormControlLabel"
import Slider from "@mui/material/Slider"
import Switch from "@mui/material/Switch"
import Typography from "@mui/material/Typography"
import { applyLaunchAtLogin, readLaunchAtLogin } from "./apply-launch-at-login.ts"
import {
  applyOverlayWindowSize,
  readOverlaySpriteSize,
  readOverlayVisible,
  setOverlayVisible,
} from "./apply-overlay-window-size.ts"
import {
  defaultCompanionSettings,
  loadCompanionSettings,
  saveCompanionSettings,
  type CompanionSettings,
} from "../src/ui/companion-settings.ts"
import {
  overlaySpriteSizeMaximum,
  overlaySpriteSizeMinimum,
  overlaySpriteSizeStep,
  clampOverlaySpriteSize,
} from "../src/ui/overlay-layout.ts"

export function CompanionSettings() {
  const [settings, setSettings] = useState<CompanionSettings>(defaultCompanionSettings)
  const [launchError, setLaunchError] = useState<string | null>(null)

  useEffect(() => {
    const loaded = loadCompanionSettings(window.localStorage)
    void Promise.all([readLaunchAtLogin(), readOverlayVisible(), readOverlaySpriteSize()]).then(
      ([launchAtLogin, overlayVisible, overlaySpriteSize]) => {
        setSettings({
          ...loaded,
          launchAtLogin: launchAtLogin ?? loaded.launchAtLogin,
          overlayVisible: overlayVisible ?? loaded.overlayVisible,
          overlaySpriteSize:
            overlaySpriteSize == null ? loaded.overlaySpriteSize : clampOverlaySpriteSize(overlaySpriteSize),
        })
      }
    )
  }, [])

  function persist(next: CompanionSettings): void {
    const previous = settings
    setSettings(next)
    saveCompanionSettings(window.localStorage, next)
    if (next.overlaySpriteSize !== previous.overlaySpriteSize) {
      void applyOverlayWindowSize(next.overlaySpriteSize)
    }
    if (next.overlayVisible !== previous.overlayVisible) {
      void setOverlayVisible(next.overlayVisible)
    }
  }

  return (
    <Box
      aria-label="settings"
      sx={{
        width: 320,
        minHeight: 280,
        px: 3,
        py: 4,
        display: "flex",
        flexDirection: "column",
        gap: 2,
        bgcolor: "#1b1b1f",
        color: "#f5f5f5",
      }}
    >
      <Typography variant="h6" component="h1">
        Settings
      </Typography>
      <FormControlLabel
        control={
          <Switch
            checked={settings.companionNotifications}
            onChange={(event) =>
              persist({ ...settings, companionNotifications: event.target.checked })
            }
          />
        }
        label="Companion events (hatch / evolve / graduate)"
      />
      <FormControlLabel
        control={
          <Switch
            checked={settings.launchAtLogin}
            onChange={(event) => {
              const launchAtLogin = event.target.checked
              persist({ ...settings, launchAtLogin })
              void applyLaunchAtLogin(launchAtLogin).then(
                () => setLaunchError(null),
                (error: unknown) => {
                  setLaunchError(error instanceof Error ? error.message : "Could not change launch at login")
                  persist({ ...settings, launchAtLogin: !launchAtLogin })
                }
              )
            }}
          />
        }
        label="Launch at login"
      />
      <FormControlLabel
        control={
          <Switch
            checked={settings.overlayVisible}
            onChange={(event) => persist({ ...settings, overlayVisible: event.target.checked })}
          />
        }
        label="Show companion"
      />
      {settings.overlayVisible ? (
        <>
          <Typography variant="body2">Companion size</Typography>
          <Slider
            aria-label="Companion size"
            min={overlaySpriteSizeMinimum}
            max={overlaySpriteSizeMaximum}
            step={overlaySpriteSizeStep}
            value={settings.overlaySpriteSize}
            valueLabelDisplay="auto"
            valueLabelFormat={(value) => `${value}px`}
            onChange={(_event, value) => {
              const overlaySpriteSize = Array.isArray(value) ? value[0] : value
              if (overlaySpriteSize === undefined) return
              persist({ ...settings, overlaySpriteSize })
            }}
          />
        </>
      ) : null}
      {launchError !== null ? (
        <Typography variant="caption" color="error" role="alert">
          {launchError}
        </Typography>
      ) : null}
    </Box>
  )
}
