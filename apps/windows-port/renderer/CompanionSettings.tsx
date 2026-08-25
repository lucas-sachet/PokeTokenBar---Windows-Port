import { useEffect, useState } from "react"
import Box from "@mui/material/Box"
import FormControlLabel from "@mui/material/FormControlLabel"
import Switch from "@mui/material/Switch"
import Typography from "@mui/material/Typography"
import { applyLaunchAtLogin, readLaunchAtLogin } from "./apply-launch-at-login.ts"
import {
  defaultCompanionSettings,
  loadCompanionSettings,
  saveCompanionSettings,
  type CompanionSettings,
} from "../src/ui/companion-settings.ts"

export function CompanionSettings() {
  const [settings, setSettings] = useState<CompanionSettings>(defaultCompanionSettings)
  const [launchError, setLaunchError] = useState<string | null>(null)

  useEffect(() => {
    const loaded = loadCompanionSettings(window.localStorage)
    void readLaunchAtLogin().then((enabled) => {
      setSettings({
        ...loaded,
        launchAtLogin: enabled ?? loaded.launchAtLogin,
      })
    })
  }, [])

  function persist(next: CompanionSettings): void {
    setSettings(next)
    saveCompanionSettings(window.localStorage, next)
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
      {launchError !== null ? (
        <Typography variant="caption" color="error" role="alert">
          {launchError}
        </Typography>
      ) : null}
    </Box>
  )
}
