// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App, describeResult } from '../src/app.js'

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
    expect(status()).toContain('Opponent holds 7 cards')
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
    act(() => void vi.advanceTimersByTime(700))
    expect(document.body.textContent).toMatch(/Opponent (played|drew|passed)/)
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
    expect(describeResult([0, 1])).toBe('The game is a draw.')
  })
})
