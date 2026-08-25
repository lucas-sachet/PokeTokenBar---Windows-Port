export class AuthMissingError extends Error {
  readonly code = "AUTH_MISSING" as const

  constructor(message = "Cursor access token is missing") {
    super(message)
    this.name = "AuthMissingError"
  }
}

export class InvalidPeriodError extends Error {
  readonly code = "INVALID_PERIOD" as const

  constructor(message = "Billing period is invalid") {
    super(message)
    this.name = "InvalidPeriodError"
  }
}

export class IdentityMissingError extends Error {
  readonly code = "IDENTITY_MISSING" as const

  constructor(message: string) {
    super(message)
    this.name = "IdentityMissingError"
  }
}

export class RpcError extends Error {
  readonly code = "RPC_ERROR" as const
  readonly httpStatus: number
  readonly failedMethod: string

  constructor(failedMethod: string, httpStatus: number, sanitizedDetail: string) {
    super(`${failedMethod} failed: HTTP ${httpStatus}${sanitizedDetail ? ` ${sanitizedDetail}` : ""}`)
    this.name = "RpcError"
    this.failedMethod = failedMethod
    this.httpStatus = httpStatus
  }
}

const jwtPattern = /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9._-]{10,}/g

export function sanitizeErrorText(text: unknown): string {
  let value = String(text ?? "")
  value = value.replace(/Bearer\s+\S+/gi, "Bearer [redacted]")
  value = value.replace(jwtPattern, "[redacted-jwt]")
  value = value.replace(/Cookie:\s*[^\n\r]+/gi, "Cookie: [redacted]")
  return value.slice(0, 800)
}
