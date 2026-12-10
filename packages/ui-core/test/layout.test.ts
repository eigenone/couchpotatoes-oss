import { describe, expect, it } from 'vitest'
import { layoutHand } from '../src/index.js'

describe('layoutHand', () => {
  it('returns no cards for an empty hand', () => {
    const layout = layoutHand({ count: 0, width: 300, cardWidth: 60 })
    expect(layout.cards).toEqual([])
    expect(layout.overlapping).toBe(false)
    expect(layout.contentWidth).toBe(0)
  })

  it('centres a single card', () => {
    const { cards } = layoutHand({ count: 1, width: 300, cardWidth: 60 })
    expect(cards).toEqual([{ x: 120, y: 0, rotation: 0, z: 0 }])
  })

  it('spaces cards by the gap and centres them when they fit', () => {
    const layout = layoutHand({ count: 3, width: 300, cardWidth: 60, gap: 10 })
    expect(layout.step).toBe(70)
    expect(layout.overlapping).toBe(false)
    expect(layout.cards.map((c) => c.x)).toEqual([50, 120, 190])
    expect(layout.cards.map((c) => c.z)).toEqual([0, 1, 2])
  })

  it('overlaps evenly and fills the width when the hand is too wide', () => {
    const layout = layoutHand({ count: 8, width: 300, cardWidth: 60 })
    expect(layout.overlapping).toBe(true)
    expect(layout.step).toBeCloseTo(240 / 7, 1)
    expect(layout.cards[0]!.x).toBe(0)
    const last = layout.cards[7]!
    expect(last.x + 60).toBeCloseTo(300, 1)
  })

  it('never packs cards closer than minStep on narrow containers', () => {
    const layout = layoutHand({ count: 20, width: 200, cardWidth: 60, minStep: 16 })
    expect(layout.step).toBe(16)
    expect(layout.contentWidth).toBe(60 + 19 * 16)
    expect(layout.contentWidth).toBeGreaterThan(200)
    expect(layout.cards[0]!.x).toBe(0)
  })

  it('keeps straight hands flat and unrotated', () => {
    const { cards } = layoutHand({ count: 5, width: 400, cardWidth: 60 })
    expect(cards.every((c) => c.y === 0 && c.rotation === 0)).toBe(true)
  })

  it('fans symmetrically with the edges lowest', () => {
    const { cards } = layoutHand({ count: 5, width: 400, cardWidth: 60, mode: 'fan' })
    expect(cards.map((c) => c.rotation)).toEqual([-8, -4, 0, 4, 8])
    expect(cards[2]!.y).toBe(0)
    expect(cards[0]!.y).toBe(16)
    expect(cards[4]!.y).toBe(16)
    expect(cards[1]!.y).toBe(cards[3]!.y)
  })

  it('caps the fan angle for large hands', () => {
    const { cards } = layoutHand({ count: 30, width: 600, cardWidth: 60, mode: 'fan' })
    expect(cards[0]!.rotation).toBe(-24)
    expect(cards[29]!.rotation).toBe(24)
  })

  it('does not rotate a single fanned card', () => {
    const { cards } = layoutHand({ count: 1, width: 300, cardWidth: 60, mode: 'fan' })
    expect(cards[0]).toEqual({ x: 120, y: 0, rotation: 0, z: 0 })
  })

  it('rejects invalid input', () => {
    expect(() => layoutHand({ count: -1, width: 300, cardWidth: 60 })).toThrow(RangeError)
    expect(() => layoutHand({ count: 1.5, width: 300, cardWidth: 60 })).toThrow(RangeError)
    expect(() => layoutHand({ count: 3, width: NaN, cardWidth: 60 })).toThrow(RangeError)
    expect(() => layoutHand({ count: 3, width: 300, cardWidth: -1 })).toThrow(RangeError)
  })
})
