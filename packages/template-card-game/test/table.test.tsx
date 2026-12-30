// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Table } from '../src/table.js'

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const options = () => screen.getAllByRole('option')
const live = () => document.querySelector('[aria-live]')!.textContent!
/** Everything the live region says, in order: it speaks queued messages one at a time. */
function spoken(): string[] {
  const said: string[] = []
  for (let i = 0; i < 20; i++) {
    if (live()) said.push(live())
    act(() => void vi.advanceTimersByTime(1))
  }
  return said
}

describe('High Card table', () => {
  it('deals five cards and starts on your turn', () => {
    render(<Table />)
    expect(screen.getByRole('heading', { name: 'High Card' })).toBeTruthy()
    expect(options()).toHaveLength(5)
    expect(screen.getByRole('main').querySelector('p')!.textContent).toContain('Your turn')
  })

  it('plays a card from the keyboard, the bots answer, and the round is announced', () => {
    render(<Table />)
    const first = options()[0]!
    first.focus()
    fireEvent.keyDown(first, { key: 'Enter' })
    fireEvent.keyDown(first, { key: 'Enter' })
    expect(options()).toHaveLength(4)
    expect(spoken()[0]).toMatch(/^You played the .*Seat 1 played the .*(Nobody takes|[Tt]akes?) the round/)
  })

  it('plays to the end, names a result and stops accepting plays', () => {
    render(<Table numPlayers={3} />)
    for (let i = 0; i < 5; i++) {
      const card = options()[0]!
      fireEvent.keyDown(card, { key: 'Enter' })
      fireEvent.keyDown(card, { key: 'Enter' })
    }
    expect(screen.queryAllByRole('option')).toHaveLength(0)
    expect(screen.getByRole('main').querySelector('p')!.textContent).toMatch(/You win!|draw|Seat \d wins/)
    expect(spoken().at(-1)).toContain('Game over')
  })
})
