// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App, describeDraw, describeResult } from '../src/app.js'

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(0) // the table seeds itself from the clock, so this pins the deal
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const status = () => screen.getByRole('main').querySelector('p')!.textContent!

describe('Crazy Eights browser demo', () => {
  it('deals a table and starts on your turn', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Crazy Eights' })).toBeTruthy()
    expect(screen.getAllByRole('option')).toHaveLength(7)
    expect(status()).toContain('Your turn.')
    expect(status()).toContain("Opponent holds 7 cards.")
  })

  it("shows the opponent's hand face down, outside the tab order, and keeps it in step", () => {
    render(<App />)
    const group = () => screen.getByRole('group', { name: /^Opponent's hand/ })
    expect(group().getAttribute('aria-label')).toBe("Opponent's hand, 7 cards")
    expect(group().querySelectorAll('.cp-card')).toHaveLength(7)
    expect(group().querySelectorAll('[tabindex], [draggable="true"]')).toHaveLength(0)
    // Face-down cards carry no identity: no rank or suit text anywhere in the group.
    expect(group().textContent).toBe('')
    expect(group().innerHTML).not.toMatch(/hearts|spades|clubs|diamonds/i)
    // Only your own hand is in the options list.
    expect(screen.getAllByRole('option')).toHaveLength(7)
  })

  it('lets the opponent move after you, and announces it', () => {
    render(<App />)
    // With the pinned deal the 3♣ (fourth card) matches the 10♣ on the pile.
    const key = (name: string) => fireEvent.keyDown(document.activeElement!, { key: name })
    screen.getAllByRole('option')[0]!.focus()
    key('Home')
    for (let i = 0; i < 3; i++) key('ArrowRight')
    key('Enter')
    key('Enter')
    expect(status()).toContain('Opponent is thinking')
    const opponent = () => screen.getByRole('group', { name: /^Opponent's hand/ })
    expect(opponent().hasAttribute('data-active')).toBe(true)
    act(() => void vi.advanceTimersByTime(700))
    expect(document.body.textContent).toMatch(/Opponent (played|drew|passed)/)
    expect(opponent().hasAttribute('data-active')).toBe(false) // the turn is back with you
  })

  describe('drag to play', () => {
    function drag(card: HTMLElement) {
      const pile = document.querySelector<HTMLElement>('[data-drop-target="pile"]')!
      vi.spyOn(pile, 'getBoundingClientRect').mockReturnValue({
        left: 100, top: 0, width: 100, height: 100, right: 200, bottom: 100, x: 100, y: 0, toJSON: () => ({}),
      })
      fireEvent.pointerDown(card, { clientX: 10, clientY: 300, pointerType: 'mouse', button: 0 })
      fireEvent.pointerMove(window, { clientX: 150, clientY: 50 })
      fireEvent.pointerUp(window, { clientX: 150, clientY: 50 })
    }

    it('plays a legal card dropped on the pile', () => {
      render(<App />)
      // With the pinned deal the 3♣ (fourth card) matches the 10♣ on the pile.
      drag(screen.getAllByRole('option')[3]!)
      expect(screen.getAllByRole('option')).toHaveLength(6)
      expect(status()).toContain('Opponent is thinking')
      expect(document.body.textContent).toContain('You played the')
    })

    it('opens the suit chooser for a dropped 8 and plays it once a suit is called', () => {
      render(<App />)
      // With the pinned deal the 8♣ is the last card in the hand.
      drag(screen.getAllByRole('option')[6]!)
      expect(screen.getAllByRole('option')).toHaveLength(7)
      expect(document.body.textContent).not.toContain('You played')
      fireEvent.click(screen.getByRole('button', { name: 'Call hearts' }))
      expect(screen.getAllByRole('option')).toHaveLength(6)
      expect(document.body.textContent).toContain('You played the')
    })

    it('rejects an illegal card dropped on the pile and keeps it in the hand', () => {
      render(<App />)
      const options = screen.getAllByRole('option')
      const illegal = options.findIndex((o) => !/♣|\b8\b|\b10\b|clubs/i.test(o.getAttribute('aria-label') ?? o.textContent ?? ''))
      drag(options[illegal]!)
      expect(screen.getAllByRole('option')).toHaveLength(7)
      expect(status()).toContain('Your turn.')
      expect(document.body.textContent).not.toContain('You played')
    })

    it('highlights the pile only while a legal card is dragged', () => {
      render(<App />)
      const pile = () => document.querySelector('[data-drop-target="pile"]')!.getAttribute('data-droppable')
      const hold = (card: HTMLElement) => {
        fireEvent.pointerDown(card, { clientX: 10, clientY: 300, pointerType: 'mouse', button: 0 })
        fireEvent.pointerMove(window, { clientX: 40, clientY: 250 })
      }
      const options = screen.getAllByRole('option')
      expect(pile()).toBeNull()
      // With the pinned deal the 3♣ (fourth card) matches the 10♣ on the pile.
      hold(options[3]!)
      expect(pile()).toBe('true')
      fireEvent.keyDown(window, { key: 'Escape' })
      expect(pile()).toBeNull()
      const illegal = options.findIndex((o) => !/♣|\b8\b|\b10\b|clubs/i.test(o.getAttribute('aria-label') ?? o.textContent ?? ''))
      hold(options[illegal]!)
      expect(pile()).toBeNull()
    })
  })

  it('sorts the hand for display by suit then rank, and plays the card you chose', () => {
    render(<App />)
    const labels = () => screen.getAllByRole('option').map((o) => o.getAttribute('aria-label') ?? o.textContent ?? '')
    const before = labels()
    const sort = screen.getByRole('button', { name: 'Sort hand' })
    expect(sort.getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(sort)
    expect(sort.getAttribute('aria-pressed')).toBe('true')
    const after = labels()
    expect([...after].sort()).toEqual([...before].sort())
    // Clubs come first, ace low, so the pinned deal's 3♣ and 8♣ lead the sorted hand.
    expect(after[0]).toMatch(/3.*clubs/i)
    expect(after[1]).toMatch(/8.*clubs/i)
    // Playing the first sorted card plays the 3♣, not whatever sat first in deal order.
    const key = (name: string) => fireEvent.keyDown(document.activeElement!, { key: name })
    screen.getAllByRole('option')[0]!.focus()
    key('Home')
    key('Enter')
    key('Enter')
    expect(document.body.textContent).toMatch(/You played the 3 of clubs/i)
  })

  it('plays 3- and 4-player games to the end against named bots', () => {
    for (const n of [3, 4]) {
      render(<App />)
      fireEvent.click(screen.getByRole('button', { name: `${n} players` }))
      expect(screen.getByRole('button', { name: `${n} players` }).getAttribute('aria-pressed')).toBe('true')
      expect(screen.getAllByRole('option')).toHaveLength(5)
      expect(screen.getAllByRole('group', { name: /^Bot \d's hand, 5 cards$/ })).toHaveLength(n - 1)
      expect(status()).toContain('Bot 1 holds 5 cards.')
      expect(status()).toContain(`Bot ${n - 1} holds 5 cards.`)
      // You take the first card that is legal (else draw, else pass); the bots play their own strategy, in seat order.
      const said = new Set<string>()
      const key = (name: string) => fireEvent.keyDown(document.activeElement!, { key: name })
      for (let i = 0; i < 2000 && !/^(You win|Bot \d wins|The game is a draw)/.test(status()); i++) {
        if (status().startsWith('Your turn.')) {
          const count = screen.getAllByRole('option').length
          for (let k = 0; k < count && status().startsWith('Your turn.'); k++) {
            screen.getAllByRole('option')[0]!.focus()
            key('Home')
            for (let j = 0; j < k; j++) key('ArrowRight')
            key('Enter')
            key('Enter')
            const call = screen.queryAllByRole('button', { name: /^Call / })[0]
            if (call) fireEvent.click(call)
          }
          if (status().startsWith('Your turn.')) {
            const draw = screen.queryAllByRole('button', { name: /draw/i })[0]
            if (draw) fireEvent.click(draw)
          }
          if (status().startsWith('Your turn.')) fireEvent.click(screen.getByRole('button', { name: 'Pass' }))
        }
        act(() => void vi.advanceTimersByTime(700))
        for (const m of document.body.textContent!.matchAll(/(Bot \d) (played|drew|passed)/g)) said.add(m[1]!)
      }
      expect(status()).toMatch(/^(You win!|Bot \d wins\.|The game is a draw\.)/)
      expect(said.size).toBeGreaterThan(0)
      cleanup()
    }
  })

  it('starts a fresh deal from New game', () => {
    render(<App />)
    vi.setSystemTime(5)
    fireEvent.click(screen.getByRole('button', { name: 'New game' }))
    expect(screen.getAllByRole('option')).toHaveLength(7)
    expect(status()).toContain('Your turn.')
  })

  it('describes the outcome for the status line and live region', () => {
    expect(describeResult(undefined)).toBeUndefined()
    expect(describeResult([0])).toBe('You win!')
    expect(describeResult([1])).toBe('The opponent wins.')
    expect(describeResult([2], 4)).toBe('Bot 2 wins.')
    expect(describeResult([0], 3)).toBe('You win!')
    expect(describeResult([0, 1])).toBe('The game is a draw.')
  })

  it('mentions the reshuffle when a draw empties the discard pile into a new stock', () => {
    expect(describeDraw('You', 12)).toBe('You drew a card')
    expect(describeDraw('Opponent', 3)).toBe('Opponent drew a card')
    expect(describeDraw('You', 0)).toBe('You drew a card. The discard pile was shuffled into a new draw pile.')
    expect(describeDraw('Opponent', 0)).toBe('Opponent drew a card. The discard pile was shuffled into a new draw pile.')
  })
})
