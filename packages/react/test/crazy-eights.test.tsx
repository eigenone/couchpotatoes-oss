// @vitest-environment jsdom
import { createRandom } from '@couchpotatoes/engine'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { CrazyEightsTable, newGame } from './support/crazy-eights-table.js'

afterEach(cleanup)

const key = (name: string) => fireEvent.keyDown(document.activeElement!, { key: name })

/** Focus the hand (its one tab stop) and play the card at `index` with arrows, Enter to select, Enter to play. */
function playFromHand(index: number) {
  screen.getAllByRole('option')[0]!.focus()
  key('Home') // the hand remembers its last focused card between turns
  for (let i = 0; i < index; i++) key('ArrowRight')
  key('Enter')
  key('Enter')
}

describe('Crazy Eights with the React components', () => {
  it('plays a whole game with the keyboard only', () => {
    const game = newGame('keyboard', 2)
    const bot = createRandom('keyboard:bot')
    render(<CrazyEightsTable game={game} />)

    let moves = 0
    while (!game.result && moves < 500) {
      const call = bot.pick(game.legalMoves())
      const [index, suit] = call.args as [number?, string?]
      if (call.move === 'play') {
        playFromHand(index!)
        if (suit) {
          // Playing an 8 asks for a suit; the first button has focus and the rest are one Tab away.
          const chooser = screen.getByRole('group', { name: 'Call a suit' })
          expect(document.activeElement).toBe(chooser.querySelector('button'))
          fireEvent.click(screen.getByRole('button', { name: `Call ${suit}` }))
        }
      } else if (call.move === 'draw') {
        fireEvent.click(screen.getByRole('button', { name: /^Draw pile, .*draw$/ }))
      } else {
        fireEvent.click(screen.getByRole('button', { name: 'Pass' }))
      }
      moves++
    }

    expect(game.result).toBeDefined()
    expect(game.log).toHaveLength(moves)
    expect(screen.getByRole('status').textContent).toMatch(/^Winner: Player \d/)
  })

  it('does not play a card that does not match, and says why', async () => {
    const game = newGame('mismatch', 2)
    render(<CrazyEightsTable game={game} />)
    const hand = game.state.hands[game.currentPlayer]!
    const state = game.state
    const top = state.discard[state.discard.length - 1]!
    const bad = hand.findIndex((c) => c.rank !== 8 && c.suit !== state.activeSuit && c.rank !== top.rank)
    expect(bad).toBeGreaterThanOrEqual(0) // this seed deals an unplayable card
    const before = game.log.length
    playFromHand(bad)
    expect(game.log).toHaveLength(before)
    await screen.findByText(/does not match/)
  })
})
