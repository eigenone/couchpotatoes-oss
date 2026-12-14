// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Hand, type PlayingCard } from '../src/index.js'
import { flipKeyframes } from '../src/flip.js'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  delete (HTMLElement.prototype as { animate?: unknown }).animate
})

describe('flipKeyframes', () => {
  const a = { x: 0, y: 0, rotation: 0 }
  const b = { x: 40, y: 6, rotation: 4 }

  it('does nothing when the placement is unchanged', () => {
    expect(flipKeyframes(a, { ...a }, false)).toBeUndefined()
    expect(flipKeyframes(a, { ...a }, true)).toBeUndefined()
  })

  it('starts at the old spot, expressed as an offset from the new one', () => {
    const frames = flipKeyframes(a, b, false)!
    expect(frames[0]).toEqual({ transform: 'translate(-40px, -6px) rotate(0deg)' })
    expect(frames[1]).toEqual({ transform: 'rotate(4deg)' })
  })

  it('eases a new card in, and only fades under reduced motion', () => {
    expect(flipKeyframes(undefined, b, false)![0]).toMatchObject({ opacity: 0 })
    for (const prev of [undefined, a]) {
      const frames = flipKeyframes(prev, b, true)!
      expect(frames.every((f) => f.transform === undefined)).toBe(true)
    }
  })
})

describe('Hand FLIP', () => {
  const cards: PlayingCard[] = [
    { suit: 'hearts', rank: 12 },
    { suit: 'spades', rank: 7 },
    { suit: 'clubs', rank: 1 },
  ]
  let animate: ReturnType<typeof vi.fn>

  beforeEach(() => {
    animate = vi.fn()
    ;(HTMLElement.prototype as { animate?: unknown }).animate = animate
  })

  it('does not animate on the first render', () => {
    render(<Hand cards={cards} label="Hand" width={400} layout="fan" />)
    expect(animate).not.toHaveBeenCalled()
  })

  it('animates when a card is drawn, and the new card eases in', () => {
    const { rerender } = render(<Hand cards={cards} label="Hand" width={400} layout="fan" />)
    rerender(<Hand cards={[...cards, { suit: 'clubs', rank: 5 }]} label="Hand" width={400} layout="fan" />)
    expect(animate).toHaveBeenCalled()
    const frames = animate.mock.calls.map((c) => c[0] as Keyframe[])
    expect(frames.some((f) => f[0]?.opacity === 0)).toBe(true)
  })

  it('only fades under prefers-reduced-motion', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce') }))
    const { rerender } = render(<Hand cards={cards} label="Hand" width={400} layout="fan" />)
    rerender(<Hand cards={cards.slice(0, 2)} label="Hand" width={400} layout="fan" />)
    expect(animate).toHaveBeenCalled()
    for (const call of animate.mock.calls) {
      expect((call[0] as Keyframe[]).every((f) => f.transform === undefined)).toBe(true)
    }
  })

  it('does not animate when nothing moved', () => {
    const { rerender } = render(<Hand cards={cards} label="Hand" width={400} />)
    rerender(<Hand cards={[...cards]} label="Hand" width={400} />)
    expect(animate).not.toHaveBeenCalled()
  })
})
