import { DatabaseSync } from "node:sqlite"
import { AuthMissingError } from "../errors.js"

const accessTokenKey = "cursorAuth/accessToken"

export function readCursorAccessTokenFromItemTable(databasePath: string): string {
  const uri = `file:${databasePath.replaceAll("\\", "/")}?mode=ro`
  const database = new DatabaseSync(uri, { readOnly: true })
  try {
    const row = database
      .prepare("SELECT value FROM ItemTable WHERE key = ? LIMIT 1")
      .get(accessTokenKey) as { value?: unknown } | undefined
    const token = row?.value
    if (typeof token !== "string" || token.length === 0) {
      throw new AuthMissingError()
    }
    return token
  } finally {
    database.close()
  }
}
