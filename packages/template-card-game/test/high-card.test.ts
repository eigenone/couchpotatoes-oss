import { describe, expect, it } from 'vitest'
import { createGame, playRandomGame, replay, type Card } from '@couchpotatoes/engine'
import { highCard } from '../src/index.js'

const c = (rank: Card['rank'], suit: Card['suit'] = 'clubs'): Card => ({ rank, suit })

/** A 3-player game with known hands, so rounds are predictable. */
function rigged(hands: Card[][]) {
  const def = { ...highCard, setup: () => ({ hands: structuredClone(hands), table: [], wins: hands.map(() => 0) }) }
  return createGame(def, { numPlayers: hands.length, seed: 'x' })
}

describe('High Card', () => {
  it('deals five cards to each player', () => {
    const game = createGame(highCard, { numPlayers: 4, seed: 'deal' })
    expect(game.state.hands.map((h) => h.length)).toEqual([5, 5, 5, 5])
  })

  it('scores a round for the highest card, aces high', () => {
    const game = rigged([[c(13), c(2)], [c(1), c(3)], [c(12), c(4)]])
    for (let i = 0; i < 3; i++) expect(game.move('play', 0).ok).toBe(true)
    expect(game.state.wins).toEqual([0, 1, 0])
    expect(game.state.table).toEqual([])
    expect(game.currentPlayer).toBe(0)
  })

  it('scores nothing when the highest card is tied', () => {
    const game = rigged([[c(9, 'hearts')], [c(9, 'spades')], [c(2)]])
    for (let i = 0; i < 3; i++) game.move('play', 0)
    expect(game.state.wins).toEqual([0, 0, 0])
  })

  it('rejects a card that is not in your hand', () => {
    const game = rigged([[c(5)], [c(6)]])
    const res = game.move('play', 3)
    expect(res.ok).toBe(false)
    expect(game.state.table).toEqual([])
  })

  it('ends after five rounds with the most round wins as the winner', () => {
    const { game, outcome } = playRandomGame(highCard, { numPlayers: 3, seed: 'full' })
    expect(outcome).toBe('finished')
    const most = Math.max(...game.state.wins)
    expect(game.result!.winners).toEqual(game.state.wins.flatMap((n, s) => (n === most ? [s] : [])))
  })

  it('hides other hands but shows the table and scores', () => {
    const game = createGame(highCard, { numPlayers: 3, seed: 'view' })
    game.move('play', 0)
    const view = game.view(1).state
    expect(view.hands[0]).toBeNull()
    expect(view.hands[1]).toHaveLength(5)
    expect(view.handSizes).toEqual([4, 5, 5])
    expect(view.table).toHaveLength(1)
  })

  it('always terminates, for every player count and many seeds', () => {
    for (let numPlayers = 2; numPlayers <= 6; numPlayers++) {
      for (let seed = 0; seed < 25; seed++) {
        const { outcome } = playRandomGame(highCard, { numPlayers, seed: `s${seed}` })
        expect(outcome).toBe('finished')
      }
    }
  })

  it('replays identically from its seed and log', () => {
    const { game } = playRandomGame(highCard, { numPlayers: 4, seed: 'replay' })
    const again = replay(highCard, { numPlayers: 4, seed: 'replay', log: game.log })
    expect(again.state).toEqual(game.state)
  })
})
