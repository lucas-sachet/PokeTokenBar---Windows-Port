export const cursorAccessTokenEnvironmentName = "PTB_CURSOR_ACCESS_TOKEN"

export function cursorAccessTokenFromEnvironment(
  environment: NodeJS.ProcessEnv = process.env
): string | undefined {
  const token = environment[cursorAccessTokenEnvironmentName]?.trim() ?? ""
  if (token.length === 0) return undefined
  return token
}
