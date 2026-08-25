import { randomInt } from "node:crypto"

/** Swift-style `rng.next() % total` using CSPRNG. `exclusiveMax <= 0` yields 0. */
export function cryptographicHatchInteger(exclusiveMax: number): number {
  if (!Number.isInteger(exclusiveMax) || exclusiveMax <= 0) return 0
  return randomInt(exclusiveMax)
}
