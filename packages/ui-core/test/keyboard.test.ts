import { describe, expect, it } from 'vitest'
import { applyIntent, createHand, keyToIntent, toggleSelected, type HandState, type KeyIntent } from '../src/index.js'

function press(state: HandState, key: string) {
  const intent = keyToIntent(key)
  if (!intent) throw new Error(`unmapped key ${key}`)
  return applyIntent(state, intent)
}

describe('keyToIntent', () => {
  it('maps navigation keys', () => {
    expect(keyToIntent('ArrowRight')).toEqual({ type: 'focus', target: 'next' })
    expect(keyToIntent('ArrowLeft')).toEqual({ type: 'focus', target: 'previous' })
    expect(keyToIntent('Home')).toEqual({ type: 'focus', target: 'first' })
    expect(keyToIntent('End')).toEqual({ type: 'focus', target: 'last' })
  })

  it('swaps left and right in right-to-left layouts', () => {
    expect(keyToIntent('ArrowRight', { direction: 'rtl' })).toEqual({ type: 'focus', target: 'previous' })
    expect(keyToIntent('ArrowLeft', { direction: 'rtl' })).toEqual({ type: 'focus', target: 'next' })
  })

  it('maps activation and cancel, and ignores other keys', () => {
    expect(keyToIntent('Enter')).toEqual({ type: 'activate', key: 'Enter' })
    expect(keyToIntent(' ')).toEqual({ type: 'activate', key: ' ' })
    expect(keyToIntent('Escape')).toEqual({ type: 'cancel' })
    expect(keyToIntent('a')).toBeNull()
    expect(keyToIntent('Tab')).toBeNull()
  })
})

describe('applyIntent', () => {
  it('moves focus without events', () => {
    const r = press(createHand({ count: 3 }), 'End')
    expect(r.state.focus).toBe(2)
    expect(r.event).toBeUndefined()
  })

  it('single mode: first Enter selects, second plays and clears', () => {
    const first = press(createHand({ count: 3 }), 'Enter')
    expect(first.state.selected).toEqual([0])
    expect(first.event).toBeUndefined()
    const second = press(first.state, ' ')
    expect(second.event).toEqual({ type: 'play', indexes: [0] })
    expect(second.state.selected).toEqual([])
  })

  it('single mode: moving focus keeps the selection, so play needs the selected card', () => {
    let r = press(createHand({ count: 3 }), 'Enter')
    r = press(r.state, 'ArrowRight')
    expect(r.state.selected).toEqual([0])
    r = press(r.state, 'Enter')
    expect(r.state.selected).toEqual([1])
    expect(r.event).toBeUndefined()
  })

  it('multi mode: Space toggles, Enter plays the selection', () => {
    let s = createHand({ count: 4, mode: 'multi' })
    s = press(s, ' ').state
    s = press(press(s, 'ArrowRight').state, 'ArrowRight').state
    s = press(s, ' ').state
    expect(s.selected).toEqual([0, 2])
    const r = press(s, 'Enter')
    expect(r.event).toEqual({ type: 'play', indexes: [0, 2] })
    expect(r.state.selected).toEqual([])
  })

  it('multi mode: Enter with no selection plays the focused card', () => {
    const r = press(createHand({ count: 3, mode: 'multi', focus: 1 }), 'Enter')
    expect(r.event).toEqual({ type: 'play', indexes: [1] })
  })

  it('Escape clears the selection first, then emits cancel', () => {
    const selected = toggleSelected(createHand({ count: 2 }), 1)
    const first = press(selected, 'Escape')
    expect(first.state.selected).toEqual([])
    expect(first.event).toBeUndefined()
    expect(press(first.state, 'Escape').event).toEqual({ type: 'cancel' })
  })

  it('does nothing for an empty hand', () => {
    const empty = createHand({ count: 0 })
    const intent: KeyIntent = { type: 'activate', key: 'Enter' }
    expect(applyIntent(empty, intent)).toEqual({ state: empty })
  })
})
