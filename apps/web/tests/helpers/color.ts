export type RGB = { r: number; g: number; b: number; a: number }

export function parseColor(value: string): RGB {
  const raw = value.trim()
  if (raw.startsWith('#')) {
    let hex = raw.slice(1)
    if (hex.length === 3 || hex.length === 4) {
      hex = hex
        .split('')
        .map((char) => char + char)
        .join('')
    }
    return {
      r: Number.parseInt(hex.slice(0, 2), 16),
      g: Number.parseInt(hex.slice(2, 4), 16),
      b: Number.parseInt(hex.slice(4, 6), 16),
      a: hex.length >= 8 ? Number.parseInt(hex.slice(6, 8), 16) / 255 : 1,
    }
  }
  const rgbMatch = raw.match(/^rgba?\(([^)]+)\)$/)
  if (rgbMatch) {
    const parts = rgbMatch[1]
      .split(/[\s,/]+/)
      .filter(Boolean)
      .map((part) => Number.parseFloat(part))
    return { r: parts[0], g: parts[1], b: parts[2], a: parts[3] ?? 1 }
  }
  const srgbMatch = raw.match(/^color\(srgb\s+([^)]+)\)$/)
  if (srgbMatch) {
    const parts = srgbMatch[1]
      .split(/[\s/]+/)
      .filter(Boolean)
      .map((part) => Number.parseFloat(part))
    return {
      r: parts[0] * 255,
      g: parts[1] * 255,
      b: parts[2] * 255,
      a: parts[3] ?? 1,
    }
  }
  throw new Error(`Unsupported color: ${value}`)
}

export function compositeOver(top: RGB, base: RGB): RGB {
  const alpha = top.a + base.a * (1 - top.a)
  if (alpha === 0) return { r: 0, g: 0, b: 0, a: 0 }
  return {
    r: (top.r * top.a + base.r * base.a * (1 - top.a)) / alpha,
    g: (top.g * top.a + base.g * base.a * (1 - top.a)) / alpha,
    b: (top.b * top.a + base.b * base.a * (1 - top.a)) / alpha,
    a: alpha,
  }
}

export function relativeLuminance(value: RGB) {
  const channel = (part: number) => {
    const normalized = part / 255
    return normalized <= 0.04045 ? normalized / 12.92 : Math.pow((normalized + 0.055) / 1.055, 2.4)
  }
  return 0.2126 * channel(value.r) + 0.7152 * channel(value.g) + 0.0722 * channel(value.b)
}

export function contrastRatio(foreground: RGB, background: RGB) {
  const a = relativeLuminance(foreground)
  const b = relativeLuminance(background)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

export function hueOf(value: RGB) {
  const r = value.r / 255
  const g = value.g / 255
  const b = value.b / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const delta = max - min
  if (delta === 0) return 0
  let h: number
  if (max === r) h = ((g - b) / delta) % 6
  else if (max === g) h = (b - r) / delta + 2
  else h = (r - g) / delta + 4
  return (h * 60 + 360) % 360
}

export function saturationOf(value: RGB) {
  const max = Math.max(value.r, value.g, value.b) / 255
  const min = Math.min(value.r, value.g, value.b) / 255
  const lightness = (max + min) / 2
  if (max === min) return 0
  const delta = max - min
  return lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min)
}

export function isExcludedViolet(value: RGB) {
  if (value.a === 0 || saturationOf(value) < 0.12) return false
  const hue = hueOf(value)
  return hue > 230 && hue < 345
}
