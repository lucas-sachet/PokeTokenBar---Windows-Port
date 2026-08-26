import assert from "node:assert/strict"
import { test } from "node:test"
import { MemoryUsageCache } from "../src/cache/memory-usage-cache.js"
import type { ConnectTransport } from "../src/connect/dashboard-client.js"
import {
  encodeBytesField,
  encodeDoubleField,
  encodeIntField,
  encodeMessage,
  encodeStringField,
} from "../src/connect/protobuf.js"
import { WindowsCursorUsageAdapter } from "../src/cursor/windows-cursor-usage-adapter.js"
import { AuthMissingError, InvalidPeriodError, RpcError } from "../src/errors.js"

function encodeTeam(id: number): Buffer {
  return encodeBytesField(1, encodeMessage([encodeIntField(2, id)]))
}

function encodeDashboardUserId(userId: number): Buffer {
  return encodeIntField(4, userId)
}

function encodeBillingCycle(start: bigint, end: bigint): Buffer {
  return encodeMessage([encodeIntField(1, start), encodeIntField(2, end)])
}

function encodeUsage(): Buffer {
  return encodeMessage([
    encodeBytesField(
      1,
      encodeMessage([
        encodeStringField(1, "auto-smart"),
        encodeIntField(2, 1),
        encodeIntField(3, 1),
        encodeIntField(4, 1),
        encodeIntField(5, 1),
        encodeDoubleField(6, 0.5),
      ])
    ),
    encodeBytesField(
      1,
      encodeMessage([
        encodeStringField(1, "auto-smart"),
        encodeIntField(2, 2),
        encodeIntField(3, 2),
        encodeIntField(4, 2),
        encodeIntField(5, 2),
        encodeDoubleField(6, 0.5),
      ])
    ),
    encodeIntField(2, 10),
    encodeIntField(3, 20),
    encodeIntField(4, 30),
    encodeIntField(5, 40),
    encodeDoubleField(6, 8),
  ])
}

function scriptedTransport(replies: Record<string, Buffer | Error>): ConnectTransport & {
  calls: string[]
} {
  const calls: string[] = []
  return {
    calls,
    async unary(serviceMethod: string): Promise<Buffer> {
      calls.push(serviceMethod)
      const reply = replies[serviceMethod]
      if (reply instanceof Error) throw reply
      if (reply === undefined) throw new Error(`unexpected method ${serviceMethod}`)
      return reply
    },
  }
}

const start = 1755006354000n
const end = 1757684754000n

test("adapter maps billed usage and merges repeated models", async () => {
  const transport = scriptedTransport({
    "aiserver.v1.DashboardService/GetTeams": encodeTeam(11),
    "aiserver.v1.DashboardService/IsOnNewPricing": encodeDashboardUserId(22),
    "aiserver.v1.DashboardService/GetMonthlyBillingCycle": encodeBillingCycle(start, end),
    "aiserver.v1.DashboardService/GetAggregatedUsageEvents": encodeUsage(),
  })

  const adapter = new WindowsCursorUsageAdapter({
    databasePath: "C:\\unused\\state.vscdb",
    readAccessToken: () => "fixture-access-token-not-real",
    transport,
  })

  const snapshot = await adapter.fetchSnapshot()
  assert.equal(snapshot.totalTokens, 100)
  assert.equal(snapshot.inputTokens, 10)
  assert.equal(snapshot.models.length, 1)
  assert.equal(snapshot.models[0]?.modelIntent, "auto-smart")
  assert.equal(snapshot.models[0]?.totalTokens, 12)
  assert.equal(snapshot.periodStart.toISOString(), new Date(Number(start)).toISOString())
})

test("adapter fails closed when auth is absent", async () => {
  const adapter = new WindowsCursorUsageAdapter({
    databasePath: "C:\\unused\\state.vscdb",
    readAccessToken: () => {
      throw new AuthMissingError()
    },
    transport: scriptedTransport({}),
  })
  await assert.rejects(() => adapter.fetchSnapshot(), AuthMissingError)
})

test("adapter rejects an invalid billing period before usage RPC", async () => {
  const transport = scriptedTransport({
    "aiserver.v1.DashboardService/GetTeams": encodeTeam(11),
    "aiserver.v1.DashboardService/IsOnNewPricing": encodeDashboardUserId(22),
    "aiserver.v1.DashboardService/GetMonthlyBillingCycle": encodeBillingCycle(end, start),
  })
  const adapter = new WindowsCursorUsageAdapter({
    databasePath: "C:\\unused\\state.vscdb",
    readAccessToken: () => "fixture-access-token-not-real",
    transport,
  })
  await assert.rejects(() => adapter.fetchSnapshot(), InvalidPeriodError)
  assert.equal(
    transport.calls.includes("aiserver.v1.DashboardService/GetAggregatedUsageEvents"),
    false
  )
})

test("adapter surfaces HTTP/RPC errors from the usage method", async () => {
  const transport = scriptedTransport({
    "aiserver.v1.DashboardService/GetTeams": encodeTeam(11),
    "aiserver.v1.DashboardService/IsOnNewPricing": encodeDashboardUserId(22),
    "aiserver.v1.DashboardService/GetMonthlyBillingCycle": encodeBillingCycle(start, end),
    "aiserver.v1.DashboardService/GetAggregatedUsageEvents": new RpcError(
      "aiserver.v1.DashboardService/GetAggregatedUsageEvents",
      503,
      "unavailable"
    ),
  })
  const adapter = new WindowsCursorUsageAdapter({
    databasePath: "C:\\unused\\state.vscdb",
    readAccessToken: () => "fixture-access-token-not-real",
    transport,
  })
  await assert.rejects(() => adapter.fetchSnapshot(), RpcError)
})

test("adapter cache returns the snapshot within TTL without extra RPCs", async () => {
  const transport = scriptedTransport({
    "aiserver.v1.DashboardService/GetTeams": encodeTeam(11),
    "aiserver.v1.DashboardService/IsOnNewPricing": encodeDashboardUserId(22),
    "aiserver.v1.DashboardService/GetMonthlyBillingCycle": encodeBillingCycle(start, end),
    "aiserver.v1.DashboardService/GetAggregatedUsageEvents": encodeUsage(),
  })
  const cache = new MemoryUsageCache(300_000)
  let now = 1_000
  const adapter = new WindowsCursorUsageAdapter({
    databasePath: "C:\\unused\\state.vscdb",
    readAccessToken: () => "fixture-access-token-not-real",
    transport,
    cache,
    now: () => new Date(now),
  })

  await adapter.fetchSnapshot()
  const callsAfterFirst = transport.calls.length
  now = 1_000 + 60_000
  await adapter.fetchSnapshot()
  assert.equal(transport.calls.length, callsAfterFirst)
})

test("injected access token does not require a state.vscdb file", async () => {
  const transport = scriptedTransport({
    "aiserver.v1.DashboardService/GetTeams": encodeTeam(11),
    "aiserver.v1.DashboardService/IsOnNewPricing": encodeDashboardUserId(22),
    "aiserver.v1.DashboardService/GetMonthlyBillingCycle": encodeBillingCycle(start, end),
    "aiserver.v1.DashboardService/GetAggregatedUsageEvents": encodeUsage(),
  })
  const adapter = new WindowsCursorUsageAdapter({
    readAccessToken: () => "fixture-access-token-not-real",
    transport,
  })
  const snapshot = await adapter.fetchSnapshot()
  assert.equal(snapshot.totalTokens, 100)
})
