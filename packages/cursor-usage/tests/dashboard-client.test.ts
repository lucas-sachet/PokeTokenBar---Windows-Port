import assert from "node:assert/strict"
import { test } from "node:test"
import {
  createFetchTransport,
  decodeAggregatedUsageEvents,
  getAggregatedUsageEvents,
} from "../src/connect/dashboard-client.js"
import {
  encodeDoubleField,
  encodeIntField,
  encodeMessage,
  encodeStringField,
  encodeBytesField,
} from "../src/connect/protobuf.js"
import { RpcError, sanitizeErrorText } from "../src/errors.js"

test("sanitizeErrorText redacts bearer tokens and JWTs", () => {
  const sanitized = sanitizeErrorText(
    "Authorization Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.aaa.bbb leftover"
  )
  assert.equal(sanitized.includes("Bearer [redacted]"), true)
  assert.equal(sanitized.includes("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9"), false)
})

test("GetAggregatedUsageEvents sends team_id user_id start_date end_date", async () => {
  const captured: { url?: string; body?: Buffer; authorizationPresent?: boolean } = {}
  const encodedResponse = encodeMessage([
    encodeBytesField(
      1,
      encodeMessage([
        encodeStringField(1, "composer-2.5"),
        encodeIntField(2, 3),
        encodeIntField(3, 4),
        encodeIntField(4, 5),
        encodeIntField(5, 6),
        encodeDoubleField(6, 1.25),
      ])
    ),
    encodeIntField(2, 10),
    encodeIntField(3, 20),
    encodeIntField(4, 30),
    encodeIntField(5, 40),
    encodeDoubleField(6, 9.5),
  ])

  const transport = createFetchTransport({
    baseUrl: "https://api2.cursor.sh",
    getAccessToken: () => "fixture-access-token-not-real",
    fetchImpl: async (input, init) => {
      captured.url = String(input)
      captured.body = Buffer.from(init?.body as Uint8Array)
      const headers = new Headers(init?.headers)
      captured.authorizationPresent = headers.has("Authorization")
      return new Response(encodedResponse, {
        status: 200,
        headers: { "Content-Type": "application/proto" },
      })
    },
  })

  const decoded = await getAggregatedUsageEvents(transport, {
    teamId: 20316105,
    userId: 324995335,
    startDateEpochMillis: 1755006354000n,
    endDateEpochMillis: 1757684754000n,
  })

  assert.equal(
    captured.url,
    "https://api2.cursor.sh/aiserver.v1.DashboardService/GetAggregatedUsageEvents"
  )
  assert.equal(captured.authorizationPresent, true)
  assert.deepEqual(
    captured.body,
    encodeMessage([
      encodeIntField(1, 20316105),
      encodeIntField(2, 1755006354000n),
      encodeIntField(3, 1757684754000n),
      encodeIntField(4, 324995335),
    ])
  )
  assert.equal(decoded.totalInputTokens, 10n)
  assert.equal(decoded.aggregations[0]?.modelIntent, "composer-2.5")
})

test("HTTP errors become RpcError without leaking credentials", async () => {
  const transport = createFetchTransport({
    getAccessToken: () => "fixture-access-token-not-real",
    fetchImpl: async () =>
      new Response(
        JSON.stringify({ message: "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.aaa.bbb denied" }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      ),
  })

  await assert.rejects(
    () =>
      getAggregatedUsageEvents(transport, {
        teamId: 1,
        userId: 2,
        startDateEpochMillis: 1n,
        endDateEpochMillis: 2n,
      }),
    (error: unknown) => {
      assert.equal(error instanceof RpcError, true)
      const rpcError = error as RpcError
      assert.equal(rpcError.httpStatus, 401)
      assert.equal(rpcError.message.includes("fixture-access-token-not-real"), false)
      assert.equal(rpcError.message.includes("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9"), false)
      assert.equal(rpcError.message.includes("[redacted]"), true)
      return true
    }
  )
})

test("empty protobuf decodes to zeroed aggregated usage", () => {
  const decoded = decodeAggregatedUsageEvents(Buffer.alloc(0))
  assert.equal(decoded.totalInputTokens, 0n)
  assert.equal(decoded.aggregations.length, 0)
  assert.equal(decoded.totalCostCents, 0)
})
