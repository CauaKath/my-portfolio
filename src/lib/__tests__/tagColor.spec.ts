import { describe, it, expect } from 'vitest'
import { isHexColor, tagBackgroundColor, tagTextColor } from '../tagColor'
import { TAG_COLORS } from '../tag'

describe('isHexColor', () => {
  it('accepts #RRGGBB in either case', () => {
    expect(isHexColor('#0369A1')).toBe(true)
    expect(isHexColor('#abcdef')).toBe(true)
  })

  it('rejects anything else', () => {
    expect(isHexColor('0369A1')).toBe(false)
    expect(isHexColor('#fff')).toBe(false)
    expect(isHexColor('#12345g')).toBe(false)
    expect(isHexColor('red')).toBe(false)
    expect(isHexColor('')).toBe(false)
  })
})

describe('tagTextColor', () => {
  it('is the tag color itself', () => {
    expect(tagTextColor('#0369A1')).toBe('#0369A1')
  })

  it('falls back to slate for an invalid color', () => {
    expect(tagTextColor('nope')).toBe('#475569')
  })
})

describe('tagBackgroundColor', () => {
  it('is a light variant of the tag color', () => {
    expect(tagBackgroundColor('#000000')).toBe('#D9D9D9')
    expect(tagBackgroundColor('#FFFFFF')).toBe('#FFFFFF')
    expect(tagBackgroundColor('#0369A1')).toBe('#D9E9F1')
  })

  it('is lighter than the color for every palette color', () => {
    for (const { name, hex } of TAG_COLORS) {
      const bg = tagBackgroundColor(hex)

      expect(bg, name).toMatch(/^#[0-9A-F]{6}$/)
      expect(parseInt(bg.slice(1), 16), name).toBeGreaterThanOrEqual(parseInt(hex.slice(1), 16))
    }
  })

  it('falls back to a light slate for an invalid color', () => {
    expect(tagBackgroundColor('nope')).toBe('#F1F5F9')
  })
})
