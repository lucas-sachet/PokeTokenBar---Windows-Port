import fs from "node:fs"
import path from "node:path"

export function defaultCursorStateDatabasePath(
  appDataDirectory = process.env.APPDATA
): string {
  if (appDataDirectory === undefined || appDataDirectory.length === 0) {
    throw new Error("APPDATA is not set; cannot locate Cursor state.vscdb")
  }
  return path.join(appDataDirectory, "Cursor", "User", "globalStorage", "state.vscdb")
}

export function cursorStateDatabaseExists(databasePath: string): boolean {
  return fs.existsSync(databasePath)
}
