import { RpcError, sanitizeErrorText } from "../errors.js"
import {
  encodeIntField,
  encodeMessage,
  ProtoReader,
  readDouble,
} from "./protobuf.js"
import type { AggregatedUsageEventsResponse } from "../domain/types.js"

export const defaultCursorApiBaseUrl = "https://api2.cursor.sh"

export interface ConnectTransport {
  unary(serviceMethod: string, body: Uint8Array): Promise<Buffer>
}

export interface GetAggregatedUsageEventsRequest {
  teamId: number
  userId: number
  startDateEpochMillis: bigint
  endDateEpochMillis: bigint
}

export interface TeamMembership {
  id: number
  hasBilling: boolean
  seats: number
}

export interface BillingCycle {
  startDateEpochMillis: bigint
  endDateEpochMillis: bigint
}

export function createFetchTransport(options: {
  baseUrl?: string
  getAccessToken: () => string
  fetchImpl?: typeof fetch
}): ConnectTransport {
  const baseUrl = options.baseUrl ?? defaultCursorApiBaseUrl
  const fetchImpl = options.fetchImpl ?? fetch

  return {
    async unary(serviceMethod: string, body: Uint8Array): Promise<Buffer> {
      const accessToken = options.getAccessToken()
      let response: Response
      try {
        response = await fetchImpl(`${baseUrl}/${serviceMethod}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/proto",
            "Connect-Protocol-Version": "1",
            Accept: "application/proto",
            Authorization: `Bearer ${accessToken}`,
          },
          body,
        })
      } catch (error) {
        throw new RpcError(serviceMethod, 0, sanitizeErrorText(error))
      }

      const bytes = Buffer.from(await response.arrayBuffer())
      const contentType = response.headers.get("content-type") ?? ""
      if (!response.ok) {
        let detail = ""
        if (contentType.includes("json") || contentType.includes("text")) {
          detail = sanitizeErrorText(bytes.toString("utf8"))
        } else {
          detail = `content-type=${contentType} bytes=${bytes.length}`
        }
        throw new RpcError(serviceMethod, response.status, detail)
      }
      return bytes
    },
  }
}

export async function getTeams(transport: ConnectTransport): Promise<TeamMembership[]> {
  const bytes = await transport.unary("aiserver.v1.DashboardService/GetTeams", new Uint8Array())
  return decodeTeams(bytes)
}

export async function isOnNewPricing(transport: ConnectTransport): Promise<number | undefined> {
  const bytes = await transport.unary("aiserver.v1.DashboardService/IsOnNewPricing", new Uint8Array())
  return decodeDashboardUserId(bytes)
}

export async function getMonthlyBillingCycle(transport: ConnectTransport): Promise<BillingCycle> {
  const bytes = await transport.unary(
    "aiserver.v1.DashboardService/GetMonthlyBillingCycle",
    new Uint8Array()
  )
  return decodeBillingCycle(bytes)
}

export async function getAggregatedUsageEvents(
  transport: ConnectTransport,
  request: GetAggregatedUsageEventsRequest
): Promise<AggregatedUsageEventsResponse> {
  const body = encodeMessage([
    encodeIntField(1, request.teamId),
    encodeIntField(2, request.startDateEpochMillis),
    encodeIntField(3, request.endDateEpochMillis),
    encodeIntField(4, request.userId),
  ])
  const bytes = await transport.unary(
    "aiserver.v1.DashboardService/GetAggregatedUsageEvents",
    body
  )
  return decodeAggregatedUsageEvents(bytes)
}

export function decodeTeams(buffer: Buffer): TeamMembership[] {
  const teams: TeamMembership[] = []
  for (const field of new ProtoReader(buffer).readFields()) {
    if (field.fieldNumber !== 1 || field.bytes === undefined) continue
    let id = 0
    let hasBilling = false
    let seats = 0
    for (const inner of new ProtoReader(field.bytes).readFields()) {
      if (inner.fieldNumber === 2 && inner.varint !== undefined) id = Number(inner.varint)
      if (inner.fieldNumber === 4 && inner.varint !== undefined) seats = Number(inner.varint)
      if (inner.fieldNumber === 5 && inner.varint !== undefined) hasBilling = inner.varint !== 0n
    }
    teams.push({ id, hasBilling, seats })
  }
  return teams
}

export function decodeDashboardUserId(buffer: Buffer): number | undefined {
  for (const field of new ProtoReader(buffer).readFields()) {
    if (field.fieldNumber === 4 && field.varint !== undefined) return Number(field.varint)
  }
  return undefined
}

export function decodeBillingCycle(buffer: Buffer): BillingCycle {
  let startDateEpochMillis = 0n
  let endDateEpochMillis = 0n
  for (const field of new ProtoReader(buffer).readFields()) {
    if (field.fieldNumber === 1 && field.varint !== undefined) startDateEpochMillis = field.varint
    if (field.fieldNumber === 2 && field.varint !== undefined) endDateEpochMillis = field.varint
  }
  return { startDateEpochMillis, endDateEpochMillis }
}

export function decodeAggregatedUsageEvents(buffer: Buffer): AggregatedUsageEventsResponse {
  const aggregations: AggregatedUsageEventsResponse["aggregations"] = []
  let totalInputTokens = 0n
  let totalOutputTokens = 0n
  let totalCacheWriteTokens = 0n
  let totalCacheReadTokens = 0n
  let totalCostCents = 0

  for (const field of new ProtoReader(buffer).readFields()) {
    if (field.fieldNumber === 1 && field.bytes !== undefined) {
      let modelIntent = ""
      let inputTokens = 0n
      let outputTokens = 0n
      let cacheWriteTokens = 0n
      let cacheReadTokens = 0n
      let totalCents = 0
      for (const inner of new ProtoReader(field.bytes).readFields()) {
        if (inner.fieldNumber === 1 && inner.bytes !== undefined) {
          modelIntent = inner.bytes.toString("utf8")
        }
        if (inner.fieldNumber === 2 && inner.varint !== undefined) inputTokens = inner.varint
        if (inner.fieldNumber === 3 && inner.varint !== undefined) outputTokens = inner.varint
        if (inner.fieldNumber === 4 && inner.varint !== undefined) cacheWriteTokens = inner.varint
        if (inner.fieldNumber === 5 && inner.varint !== undefined) cacheReadTokens = inner.varint
        if (inner.fieldNumber === 6 && inner.fixed64 !== undefined) totalCents = readDouble(inner.fixed64)
      }
      aggregations.push({
        modelIntent,
        inputTokens,
        outputTokens,
        cacheWriteTokens,
        cacheReadTokens,
        totalCents,
      })
    }
    if (field.fieldNumber === 2 && field.varint !== undefined) totalInputTokens = field.varint
    if (field.fieldNumber === 3 && field.varint !== undefined) totalOutputTokens = field.varint
    if (field.fieldNumber === 4 && field.varint !== undefined) totalCacheWriteTokens = field.varint
    if (field.fieldNumber === 5 && field.varint !== undefined) totalCacheReadTokens = field.varint
    if (field.fieldNumber === 6 && field.fixed64 !== undefined) totalCostCents = readDouble(field.fixed64)
  }

  return {
    totalInputTokens,
    totalOutputTokens,
    totalCacheWriteTokens,
    totalCacheReadTokens,
    totalCostCents,
    aggregations,
  }
}
