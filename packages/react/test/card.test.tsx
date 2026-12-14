// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Card, cardLabel } from '../src/index.js'

afterEach(cleanup)

describe('Card', () => {
  it('names a face-up card by rank and suit', () => {
    render(<Card card={{ suit: 'hearts', rank: 12 }} />)
    const el = screen.getByRole('img', { name: 'Queen of hearts' })
    expect(el.getAttribute('data-face')).toBe('up')
    expect(el.textContent).toBe('Q♥')
  })

  it('uses numeric names for pip cards and Ace for 1', () => {
    expect(cardLabel({ suit: 'spades', rank: 7 })).toBe('7 of spades')
    expect(cardLabel({ suit: 'clubs', rank: 1 })).toBe('Ace of clubs')
  })

  it('does not leak a face-down card through the DOM or its name', () => {
    render(<Card card={{ suit: 'spades', rank: 1 }} faceUp={false} />)
    const el = screen.getByRole('img', { name: 'Face-down card' })
    expect(el.getAttribute('data-face')).toBe('down')
    expect(el.textContent).toBe('')
    expect(el.innerHTML).not.toMatch(/spades|♠/i)
  })

  it('renders a card without an identity as face-down', () => {
    render(<Card />)
    expect(screen.getByRole('img', { name: 'Face-down card' })).toBeTruthy()
  })

  it('supports custom faces, backs and labels', () => {
    const { rerender } = render(<Card card={{ suit: 'clubs', rank: 3 }} renderFace={(c) => <b>{`custom ${c.rank}`}</b>} />)
    expect(screen.getByText('custom 3')).toBeTruthy()
    rerender(<Card faceUp={false} renderBack={() => <i>pattern</i>} label="Opponent card" />)
    expect(screen.getByRole('img', { name: 'Opponent card' }).textContent).toBe('pattern')
  })

  it('flips when the visible side changes, not on first render', () => {
    const card = { suit: 'hearts', rank: 12 } as const
    vi.useFakeTimers()
    const { rerender } = render(<Card card={card} faceUp={false} />)
    const el = screen.getByRole('img', { name: 'Face-down card' })
    expect(el.hasAttribute('data-flipping')).toBe(false)
    rerender(<Card card={card} faceUp />)
    const up = screen.getByRole('img', { name: 'Queen of hearts' })
    expect(up.getAttribute('data-flipping')).toBe('true')
    act(() => { vi.advanceTimersByTime(300) })
    expect(up.hasAttribute('data-flipping')).toBe(false)
    vi.useRealTimers()
  })

  it('does not flip when only the label or card changes on the same side', () => {
    const { rerender } = render(<Card card={{ suit: 'hearts', rank: 12 }} />)
    rerender(<Card card={{ suit: 'spades', rank: 3 }} />)
    expect(screen.getByRole('img', { name: '3 of spades' }).hasAttribute('data-flipping')).toBe(false)
  })

  it('ships a reduced-motion fade for the flip', async () => {
    const { readFile } = await import('node:fs/promises')
    const css = await readFile(`${process.cwd()}/packages/react/src/styles.css`, 'utf8')
    expect(css).toMatch(/prefers-reduced-motion: reduce\)[^}]*data-flipping[^}]*cp-card-fade/)
  })
})
