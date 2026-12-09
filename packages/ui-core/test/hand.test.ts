import { describe, expect, it } from 'vitest'
import {
  clearSelection,
  createHand,
  focusCard,
  moveFocus,
  setCount,
  tabIndexFor,
  toggleSelected,
} from '../src/index.js'

describe('hand focus', () => {
  it('starts on the first card with nothing selected', () => {
    expect(createHand({ count: 5 })).toEqual({ count: 5, focus: 0, selected: [], mode: 'single' })
  })

  it('rejects an invalid count', () => {
    expect(() => createHand({ count: -1 })).toThrow(RangeError)
    expect(() => createHand({ count: 1.5 })).toThrow(RangeError)
  })

  it('moves focus and stops at the ends', () => {
    let h = createHand({ count: 3 })
    h = moveFocus(h, 'previous')
    expect(h.focus).toBe(0)
    h = moveFocus(moveFocus(h, 'next'), 'next')
    expect(h.focus).toBe(2)
    expect(moveFocus(h, 'next').focus).toBe(2)
    expect(moveFocus(h, 'first').focus).toBe(0)
    expect(moveFocus(moveFocus(h, 'first'), 'last').focus).toBe(2)
  })

  it('handles an empty hand', () => {
    const h = createHand({ count: 0, focus: 4 })
    expect(h.focus).toBe(0)
    expect(moveFocus(h, 'last').focus).toBe(0)
    expect(toggleSelected(h)).toBe(h)
  })

  it('clamps pointer focus into range', () => {
    expect(focusCard(createHand({ count: 4 }), 99).focus).toBe(3)
    expect(focusCard(createHand({ count: 4 }), -2).focus).toBe(0)
  })

  it('uses a roving tabindex: only the focused card is a tab stop', () => {
    const h = focusCard(createHand({ count: 3 }), 1)
    expect([0, 1, 2].map((i) => tabIndexFor(h, i))).toEqual([-1, 0, -1])
  })
})

describe('hand selection', () => {
  it('single mode replaces the selection and toggles it off', () => {
    let h = createHand({ count: 4 })
    h = toggleSelected(h, 1)
    h = toggleSelected(h, 3)
    expect(h.selected).toEqual([3])
    expect(toggleSelected(h, 3).selected).toEqual([])
  })

  it('multi mode keeps selections sorted', () => {
    let h = createHand({ count: 5, mode: 'multi' })
    for (const i of [3, 1, 4]) h = toggleSelected(h, i)
    expect(h.selected).toEqual([1, 3, 4])
    expect(toggleSelected(h, 3).selected).toEqual([1, 4])
  })

  it('ignores out-of-range indexes', () => {
    const h = createHand({ count: 2 })
    expect(toggleSelected(h, 2)).toBe(h)
    expect(toggleSelected(h, -1)).toBe(h)
  })

  it('clears the selection', () => {
    const h = toggleSelected(createHand({ count: 2 }), 0)
    expect(clearSelection(h).selected).toEqual([])
  })

  it('does not mutate the previous state', () => {
    const h = createHand({ count: 3 })
    toggleSelected(h, 1)
    expect(h.selected).toEqual([])
  })
})

describe('setCount', () => {
  it('keeps focus on the same index when a card is played and drops stale selections', () => {
    let h = createHand({ count: 4, mode: 'multi', focus: 2 })
    h = toggleSelected(toggleSelected(h, 0), 3)
    h = setCount(h, 3)
    expect(h.focus).toBe(2)
    expect(h.selected).toEqual([0])
  })

  it('pulls focus back when the last card goes', () => {
    expect(setCount(createHand({ count: 3, focus: 2 }), 2).focus).toBe(1)
    expect(setCount(createHand({ count: 3, focus: 2 }), 0).focus).toBe(0)
  })
})
