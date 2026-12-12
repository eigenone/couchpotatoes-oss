// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LiveRegion, useAnnouncer } from '../src/index.js'
import type { UseAnnouncer } from '../src/index.js'

let api: UseAnnouncer

function Harness({ interval = 1000 }: { interval?: number }) {
  api = useAnnouncer({ interval })
  return <LiveRegion message={api.message} />
}

const region = () => screen.getByRole('status')

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('LiveRegion', () => {
  it('is a polite, atomic status region', () => {
    render(<LiveRegion message="Your turn" />)
    expect(region().getAttribute('aria-live')).toBe('polite')
    expect(region().getAttribute('aria-atomic')).toBe('true')
    expect(region().textContent).toBe('Your turn')
  })

  it('can be made assertive', () => {
    render(<LiveRegion message="Game over" politeness="assertive" />)
    expect(region().getAttribute('aria-live')).toBe('assertive')
  })
})

describe('useAnnouncer', () => {
  it('speaks a burst of messages one at a time, in order', () => {
    render(<Harness interval={500} />)
    act(() => {
      api.announce('You played the queen of hearts')
      api.announce('Bob draws a card')
      api.announce('Your turn')
    })
    expect(region().textContent).toBe('You played the queen of hearts')
    act(() => void vi.advanceTimersByTime(500))
    act(() => void vi.advanceTimersByTime(0))
    expect(region().textContent).toBe('Bob draws a card')
    act(() => void vi.advanceTimersByTime(500))
    expect(region().textContent).toBe('Your turn')
    act(() => void vi.advanceTimersByTime(500))
    expect(region().textContent).toBe('')
  })

  it('announces the same text again once the region has gone quiet', () => {
    render(<Harness interval={500} />)
    act(() => api.announce('Your turn'))
    act(() => void vi.advanceTimersByTime(500))
    expect(region().textContent).toBe('')
    act(() => api.announce('Your turn'))
    expect(region().textContent).toBe('Your turn')
  })

  it('ignores blank messages', () => {
    render(<Harness />)
    act(() => api.announce('   '))
    expect(region().textContent).toBe('')
  })

  it('clear drops waiting messages and blanks the region', () => {
    render(<Harness interval={500} />)
    act(() => {
      api.announce('First')
      api.announce('Second')
    })
    expect(region().textContent).toBe('First')
    act(() => api.clear())
    expect(region().textContent).toBe('')
    act(() => void vi.advanceTimersByTime(5000))
    expect(region().textContent).toBe('')
  })
})
