//all the default and custom colors

export const DEFAULT_ACCENT = '#fc6600'

export const ACCENT_PRESETS = [
  { label: 'Terracotta', value: '#fc6600' },
  { label: 'Crimson', value: '#b53d3d' },
  { label: 'Rose', value: '#c2477a' },
  { label: 'Plum', value: '#7d5ba6' },
  { label: 'Ocean', value: '#3d7ea6' },
  { label: 'Forest', value: '#4f7a52' },
  { label: 'Mustard', value: '#c99a2e' },
  { label: 'Slate', value: '#55607a' }
]

function hexToRgb(hex) {
  const clean = hex.replace('#', '')
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean
  const num = parseInt(full, 16)
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 }
}

function rgbToHex({ r, g, b }) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)))
  return '#' + [r, g, b].map((v) => clamp(v).toString(16).padStart(2, '0')).join('')
}

function mix(hexA, hexB, weight) {
  const a = hexToRgb(hexA)
  const b = hexToRgb(hexB)
  return rgbToHex({
    r: a.r * weight + b.r * (1 - weight),
    g: a.g * weight + b.g * (1 - weight),
    b: a.b * weight + b.b * (1 - weight)
  })
}

function isValidHex(hex) {
  return typeof hex === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex)
}

//get the shade of custom color
export function deriveAccentShades(hexInput, theme) {
  const hex = isValidHex(hexInput) ? hexInput : DEFAULT_ACCENT

  //light mode will dark and dark mode will lighten
  const deep = theme === 'dark' ? mix('#ffffff', hex, 0.22) : mix('#000000', hex, 0.18)

  const soft = theme === 'dark' ? mix('#2b2733', hex, 0.35) : mix('#ffffff', hex, 0.86)

  const { r, g, b } = hexToRgb(hex)
  const shadow = `0 8px 24px rgba(${r}, ${g}, ${b}, 0.28)`

  return { base: hex, deep, soft, shadow }
}

//set the color everywhere
export function applyAccentColor(hexInput, theme) {
  const { base, deep, soft, shadow } = deriveAccentShades(hexInput, theme)
  const root = document.documentElement.style
  root.setProperty('--color-terracotta', base)
  root.setProperty('--color-terracotta-deep', deep)
  root.setProperty('--color-terracotta-soft', soft)
  root.setProperty('--shadow-terracotta', shadow)
}
