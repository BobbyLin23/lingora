let lastTimestamp = -1
let sequence = 0

function randomBytes(length: number): Uint8Array {
  if (
    typeof globalThis.crypto === 'undefined' ||
    typeof globalThis.crypto.getRandomValues !== 'function'
  ) {
    throw new Error('Secure random number generation is unavailable.')
  }
  const bytes = new Uint8Array(length)
  globalThis.crypto.getRandomValues(bytes)
  return bytes
}

function toHex(bytes: Uint8Array): string {
  let value = ''
  for (const byte of bytes) {
    value += byte.toString(16).padStart(2, '0')
  }
  return value
}

/**
 * Generate a UUIDv7 string using the browser/Node Web Crypto API.
 * IDs sort by creation millisecond; the 12-bit sequence keeps same-ms IDs monotonic.
 */
export function newUuidV7(nowMs = Date.now()): string {
  let timestamp = Math.floor(nowMs)
  if (timestamp < 0) timestamp = 0

  if (timestamp > lastTimestamp) {
    lastTimestamp = timestamp
    const seed = randomBytes(2)
    sequence = ((seed[0]! << 8) | seed[1]!) & 0x0fff
  } else {
    sequence = (sequence + 1) & 0x0fff
    if (sequence === 0) {
      lastTimestamp += 1
    }
    timestamp = lastTimestamp
  }

  const random = randomBytes(8)
  const bytes = new Uint8Array(16)
  const timestampValue = BigInt(timestamp)

  bytes[0] = Number((timestampValue >> 40n) & 0xffn)
  bytes[1] = Number((timestampValue >> 32n) & 0xffn)
  bytes[2] = Number((timestampValue >> 24n) & 0xffn)
  bytes[3] = Number((timestampValue >> 16n) & 0xffn)
  bytes[4] = Number((timestampValue >> 8n) & 0xffn)
  bytes[5] = Number(timestampValue & 0xffn)

  // Version 7: high nibble of byte 6.
  bytes[6] = 0x70 | ((sequence >> 8) & 0x0f)
  bytes[7] = sequence & 0xff
  bytes[8] = (random[0]! & 0x3f) | 0x80
  bytes[9] = random[1]!
  bytes[10] = random[2]!
  bytes[11] = random[3]!
  bytes[12] = random[4]!
  bytes[13] = random[5]!
  bytes[14] = random[6]!
  bytes[15] = random[7]!

  const hex = toHex(bytes)
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

export function isUuid(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
  )
}
