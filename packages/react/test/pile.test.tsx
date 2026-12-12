// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Deck, Pile } from '../src/index.js'

afterEach(cleanup)

describe('Deck', () => {
  it('is a button named with its size and draws on click', () => {
    const onDraw = vi.fn()
    render(<Deck count={24} onDraw={onDraw} />)
    const btn = screen.getByRole('button', { name: 'Draw pile, 24 cards, draw' })
    fireEvent.click(btn)
    expect(onDraw).toHaveBeenCalledTimes(1)
  })

  it('uses the singular for one card', () => {
    render(<Deck count={1} onDraw={() => {}} />)
    expect(screen.getByRole('button', { name: 'Draw pile, 1 card, draw' })).toBeTruthy()
  })

  it('disables an empty or disabled deck', () => {
    const onDraw = vi.fn()
    const { rerender } = render(<Deck count={0} onDraw={onDraw} />)
    const empty = screen.getByRole('button', { name: 'Draw pile, empty' }) as HTMLButtonElement
    expect(empty.disabled).toBe(true)
    fireEvent.click(empty)
    rerender(<Deck count={5} onDraw={onDraw} disabled />)
    expect((screen.getByRole('button') as HTMLButtonElement).disabled).toBe(true)
    expect(onDraw).not.toHaveBeenCalled()
  })

  it('renders a display-only group without onDraw and never exposes card identities', () => {
    render(<Deck count={3} label="Stock" />)
    const group = screen.getByRole('group', { name: 'Stock, 3 cards' })
    expect(screen.queryByRole('img')).toBeNull()
    expect(group.getAttribute('aria-label')).toBe('Stock, 3 cards')
    expect(screen.queryByRole('button')).toBeNull()
  })
})

describe('Pile', () => {
  it('names the top card and the pile size', () => {
    render(<Pile top={{ suit: 'hearts', rank: 12 }} count={12} />)
    expect(screen.getByRole('group', { name: 'Discard pile, top card Queen of hearts, 12 cards' })).toBeTruthy()
  })

  it('defaults the count to one and reports an empty pile', () => {
    const { rerender } = render(<Pile top={{ suit: 'spades', rank: 7 }} />)
    expect(screen.getByRole('group', { name: 'Discard pile, top card 7 of spades, 1 card' })).toBeTruthy()
    rerender(<Pile label="Table" />)
    const el = screen.getByRole('group', { name: 'Table, empty' })
    expect(el.getAttribute('data-empty')).toBe('true')
  })

  it('marks a droppable pile', () => {
    render(<Pile top={{ suit: 'clubs', rank: 2 }} droppable />)
    expect(screen.getByRole('group').getAttribute('data-droppable')).toBe('true')
  })
})
