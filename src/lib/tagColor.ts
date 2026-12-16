const HEX_COLOR = /^#[0-9a-fA-F]{6}$/

const FALLBACK_TEXT = '#475569'

// Share of the tag color kept in the chip background; the rest is white.
const BACKGROUND_STRENGTH = 0.15

function isHexColor(value: string): boolean {
  return HEX_COLOR.test(value)
}

// The chip background: the tag color mixed with white, so it reads as a light
// variant of the same hue. The tag color itself is the text color.
function tagBackgroundColor(hex: string): string {
  if (!isHexColor(hex)) return '#F1F5F9'

  const channels = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16)

    return Math.round(channel * BACKGROUND_STRENGTH + 255 * (1 - BACKGROUND_STRENGTH))
  })

  return `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('').toUpperCase()}`
}

function tagTextColor(hex: string): string {
  return isHexColor(hex) ? hex : FALLBACK_TEXT
}

export { isHexColor, tagBackgroundColor, tagTextColor }
