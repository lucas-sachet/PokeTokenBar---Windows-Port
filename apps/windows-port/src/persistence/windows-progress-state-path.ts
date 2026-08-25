import path from "node:path"

const progressStateFileName = "progress-state.json"
const applicationFolderName = "PokeTokenBar"

export function resolveProgressStateFilePath(
  environment: NodeJS.ProcessEnv = process.env
): string {
  const override = environment.PTB_STATE_DIR?.trim() ?? ""
  if (override.length > 0) {
    return path.join(override, progressStateFileName)
  }

  const roamingApplicationData = environment.APPDATA?.trim() ?? ""
  if (roamingApplicationData.length === 0) {
    throw new Error("APPDATA is not set; set PTB_STATE_DIR to choose a state directory")
  }

  return path.join(roamingApplicationData, applicationFolderName, progressStateFileName)
}