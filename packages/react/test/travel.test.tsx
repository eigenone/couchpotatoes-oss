// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Deck, Hand, Pile, type PlayingCard } from '../src/index.js'
import { TRAVEL_WINDOW_MS, land, launch, travelKeyframes } from '../src/travel.js'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  delete (HTMLElement.prototype as { animate?: unknown }).animate
  land('pile')
  land('hand')
})

describe('travel helpers', () => {
  it('hands a launch over once, and only while it is recent', () => {
    launch('pile', { x: 10, y: 20 }, 1000)
    expect(land('pile', 1000 + TRAVEL_WINDOW_MS)).toEqual({ x: 10, y: 20 })
    expect(land('pile', 1000)).toBeUndefined()
    launch('hand', { x: 1, y: 2 }, 1000)
    expect(land('hand', 1001 + TRAVEL_WINDOW_MS)).toBeUndefined()
  })

  it('offsets the first frame by the distance travelled, and only fades under reduced motion', () => {
    const frames = travelKeyframes({ x: 100, y: 300 }, { x: 40, y: 50 }, false, 4)
    expect(frames[0]).toEqual({ transform: 'translate(60px, 250px) rotate(4deg)' })
    expect(frames[1]).toEqual({ transform: 'rotate(4deg)' })
    expect(travelKeyframes({ x: 100, y: 300 }, { x: 40, y: 50 }, true).every((f) => f.transform === undefined)).toBe(true)
  })
})

describe('cards travelling between components', () => {
  const cards: PlayingCard[] = [
    { suit: 'hearts', rank: 12 },
    { suit: 'spades', rank: 7 },
  ]
  const queen = cards[0]!
  let animate: ReturnType<typeof vi.fn>

  beforeEach(() => {
    animate = vi.fn()
    ;(HTMLElement.prototype as { animate?: unknown }).animate = animate
    // jsdom has no layout: give each element a box whose position depends on its class.
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const left = this.closest('.cp-pile') ? 300 : this.closest('.cp-deck') ? 0 : 100
      return { left, top: 200, width: 72, height: 100, right: left + 72, bottom: 300, x: left, y: 200, toJSON() {} }
    })
  })

  function travels(): Keyframe[][] {
    return animate.mock.calls.map((c) => c[0] as Keyframe[]).filter((f) => String(f[0]?.transform).startsWith('translate'))
  }

  it('animates the pile top from the played card position', () => {
    const { rerender } = render(
      <>
        <Hand cards={cards} label="Hand" width={400} onPlay={() => {}} />
        <Pile top={{ suit: 'clubs', rank: 2 }} count={1} />
      </>,
    )
    const option = screen.getByRole('option', { name: 'Q♥, Queen of hearts' })
    fireEvent.click(option)
    fireEvent.click(option)
    rerender(
      <>
        <Hand cards={cards.slice(1)} label="Hand" width={400} onPlay={() => {}} />
        <Pile top={queen} count={2} />
      </>,
    )
    // The hand card was at x=136, the pile at x=336: the pile top starts 200px to the left.
    expect(travels().some((f) => f[0]?.transform === 'translate(-200px, 0px) rotate(0deg)')).toBe(true)
  })

  it('does not animate the pile when the top changes without a play (an opponent move)', () => {
    const { rerender } = render(<Pile top={{ suit: 'clubs', rank: 2 }} count={1} />)
    rerender(<Pile top={queen} count={2} />)
    expect(animate).not.toHaveBeenCalled()
  })

  it('animates a drawn card from the deck', () => {
    const { rerender } = render(
      <>
        <Deck count={5} onDraw={() => {}} />
        <Hand cards={cards} label="Hand" width={400} />
      </>,
    )
    fireEvent.click(screen.getByRole('button', { name: /Draw pile/ }))
    rerender(
      <>
        <Deck count={4} onDraw={() => {}} />
        <Hand cards={[...cards, { suit: 'clubs', rank: 5 }]} label="Hand" width={400} />
      </>,
    )
    expect(travels().length).toBeGreaterThan(0)
    expect(animate.mock.calls.some((c) => (c[0] as Keyframe[])[0]?.opacity === 0)).toBe(false)
  })

  it('fades instead of travelling under prefers-reduced-motion', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce') }))
    const { rerender } = render(
      <>
        <Deck count={5} onDraw={() => {}} />
        <Hand cards={cards} label="Hand" width={400} />
      </>,
    )
    fireEvent.click(screen.getByRole('button', { name: /Draw pile/ }))
    rerender(
      <>
        <Deck count={4} onDraw={() => {}} />
        <Hand cards={[...cards, { suit: 'clubs', rank: 5 }]} label="Hand" width={400} />
      </>,
    )
    expect(animate).toHaveBeenCalled()
    expect(travels()).toHaveLength(0)
  })
})
