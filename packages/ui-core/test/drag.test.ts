import { describe, expect, it } from 'vitest'
import {
  applyIntent,
  cancelDrag,
  createHand,
  focusCard,
  idleDrag,
  keyToIntent,
  moveDrag,
  playIntentFromEvent,
  pressCard,
  releaseDrag,
  targetAt,
  type DropTarget,
} from '../src/index.js'

const pile: DropTarget = { id: 'pile', x: 100, y: 0, width: 50, height: 70 }
const discard: DropTarget = { id: 'discard', x: 200, y: 0, width: 50, height: 70 }
const targets = [pile, discard]

describe('targetAt', () => {
  it('finds the target under a point and null elsewhere', () => {
    expect(targetAt(targets, { x: 120, y: 10 })).toBe('pile')
    expect(targetAt(targets, { x: 210, y: 10 })).toBe('discard')
    expect(targetAt(targets, { x: 10, y: 10 })).toBeNull()
  })

  it('prefers the later target when they overlap', () => {
    const top: DropTarget = { id: 'top', x: 110, y: 0, width: 10, height: 10 }
    expect(targetAt([pile, top], { x: 115, y: 5 })).toBe('top')
  })
})

describe('drag', () => {
  it('stays pressed until the pointer travels past the threshold', () => {
    const pressed = pressCard(2, { x: 0, y: 0 })
    expect(moveDrag(pressed, { x: 2, y: 2 }, targets)).toBe(pressed)
    expect(moveDrag(pressed, { x: 10, y: 0 }, targets).status).toBe('dragging')
    expect(moveDrag(pressed, { x: 2, y: 0 }, targets, { threshold: 1 }).status).toBe('dragging')
  })

  it('ignores moves when idle', () => {
    expect(moveDrag(idleDrag, { x: 50, y: 50 }, targets)).toBe(idleDrag)
  })

  it('reports the target being hovered while dragging', () => {
    let s = moveDrag(pressCard(1, { x: 0, y: 0 }), { x: 120, y: 10 }, targets)
    expect(s).toMatchObject({ status: 'dragging', over: 'pile' })
    s = moveDrag(s, { x: 160, y: 10 }, targets)
    expect(s).toMatchObject({ over: null })
  })

  it('plays the card when released over a target', () => {
    const s = moveDrag(pressCard(3, { x: 0, y: 0 }), { x: 120, y: 10 }, targets)
    expect(releaseDrag(s)).toEqual({
      state: idleDrag,
      intent: { type: 'play', indexes: [3], target: 'pile' },
    })
  })

  it('returns the card when released elsewhere, undragged or cancelled', () => {
    const away = moveDrag(pressCard(3, { x: 0, y: 0 }), { x: 160, y: 10 }, targets)
    expect(releaseDrag(away)).toEqual({ state: idleDrag })
    expect(releaseDrag(pressCard(3, { x: 0, y: 0 }))).toEqual({ state: idleDrag })
    expect(cancelDrag()).toBe(idleDrag)
  })
})

describe('keyboard equivalent', () => {
  it('yields the same intent as dragging the same card onto the same target', () => {
    const dragged = releaseDrag(moveDrag(pressCard(2, { x: 0, y: 0 }), { x: 120, y: 10 }, targets)).intent

    let hand = focusCard(createHand({ count: 5 }), 2)
    hand = applyIntent(hand, keyToIntent('Enter')!).state
    const { event } = applyIntent(hand, keyToIntent('Enter')!)

    expect(playIntentFromEvent(event, 'pile')).toEqual(dragged)
  })

  it('orders multi-select indexes and ignores events that are not plays', () => {
    expect(playIntentFromEvent({ type: 'play', indexes: [4, 1] }, 'pile')).toEqual({
      type: 'play',
      indexes: [1, 4],
      target: 'pile',
    })
    expect(playIntentFromEvent({ type: 'cancel' }, 'pile')).toBeNull()
    expect(playIntentFromEvent(undefined, 'pile')).toBeNull()
  })
})
