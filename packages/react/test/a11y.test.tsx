// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import axe from 'axe-core'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { Card, Deck, Hand, Pile } from '../src/index.js'
import { CrazyEightsTable, newGame } from './support/crazy-eights-table.js'

afterEach(cleanup)

const css = readFileSync(resolve(process.cwd(), 'packages/react/src/styles.css'), 'utf8')

// jsdom has no layout or computed colours, so axe's colour-contrast rule cannot run here; the palette test below covers it.
async function violations(container: Element) {
  const { violations } = await axe.run(container as HTMLElement, { rules: { 'color-contrast': { enabled: false } } })
  return violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)
}

describe.each(['light', 'dark'])('axe in the %s theme', (theme) => {
  it('finds no violations in a Crazy Eights table, including the suit chooser', async () => {
    document.documentElement.dataset.theme = theme
    const game = newGame('axe', 2)
    const { container } = render(<CrazyEightsTable game={game} />)
    expect(await violations(container)).toEqual([])
    const hand = game.state.hands[game.currentPlayer]!
    const eight = hand.findIndex((c) => c.rank === 8)
    if (eight >= 0) {
      const options = screen.getAllByRole('option')
      fireEvent.keyDown(options[eight]!, { key: 'Enter' })
      expect(await violations(container)).toEqual([])
    }
    delete document.documentElement.dataset.theme
  })

  it('finds no violations in each component on its own, face up and face down', async () => {
    const { container } = render(
      <div data-theme={theme}>
        <Card card={{ rank: 12, suit: 'hearts' }} />
        <Card faceUp={false} />
        <Hand label="Your hand" cards={[{ rank: 1, suit: 'spades' }, { rank: 7, suit: 'clubs' }]} onPlay={() => {}} />
        <Deck count={12} onDraw={() => {}} />
        <Deck count={0} onDraw={() => {}} />
        <Pile top={{ rank: 13, suit: 'diamonds' }} count={3} droppable />
      </div>,
    )
    expect(await violations(container)).toEqual([])
  })
})

function channel(c: number) {
  const v = c / 255
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
}
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16))) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}
function palette(block: string) {
  return Object.fromEntries([...block.matchAll(/--cp-card-([a-z-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1]!, m[2]!]))
}

describe('default palettes', () => {
  const light = palette(css.slice(0, css.indexOf('}')))
  const dark = palette(css.slice(css.indexOf("[data-theme='dark'] .cp-card")))
  it.each([['light', light], ['dark', dark]] as const)('%s: text meets WCAG AA (4.5:1) and borders 3:1', (_name, p) => {
    expect(contrast(p['fg']!, p['bg']!)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(p['red']!, p['bg']!)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(p['border']!, p['bg']!)).toBeGreaterThanOrEqual(3)
    expect(contrast(p['back-bg']!, p['bg']!)).toBeGreaterThanOrEqual(1.5)
  })
  it('the system dark media query uses the same values as data-theme="dark"', () => {
    const media = palette(css.slice(css.indexOf('prefers-color-scheme: dark'), css.indexOf("[data-theme='dark'] .cp-card")))
    expect(media).toEqual(dark)
  })
})
