export function normalizeSurface(surface: string): string {
  return surface.trim().replace(/\s+/g, ' ').toLocaleLowerCase('en')
}

export async function sha256Hex(value: string): Promise<string> {
  if (typeof globalThis.crypto === 'undefined' || typeof globalThis.crypto.subtle === 'undefined') {
    throw new Error('SHA-256 hashing is unavailable in this environment.')
  }
  const bytes = new TextEncoder().encode(value)
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes)
  let hex = ''
  for (const byte of new Uint8Array(digest)) {
    hex += byte.toString(16).padStart(2, '0')
  }
  return hex
}
