import { fetchCursorUsageSnapshot } from "./fetch-cursor-usage-snapshot.js"

const usage = await fetchCursorUsageSnapshot()
console.log(usage)
