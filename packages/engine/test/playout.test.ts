import { describe, expect, it } from 'vitest'
import { defineGame, invalid, playRandomGame, replay } from '../src/index.js'

/** Take Away: players alternately remove 1-3 stones; whoever takes the last stone wins. */
const takeAway = defineGame({
  name: 'Take Away',
  players: { min: 2, max: 2 },
  setup: () => ({ stones: 15, last: -1 }),
  moves: {
    take: ({ state, player }, n: number) => {
      if (n < 1 || n > 3 || n > state.stones) return invalid('Take 1-3 stones')
      state.stones -= n
      state.last = player
    },
  },
  candidates: ({ state }) => [1, 2, 3].filter((n) => n <= state.stones).map((n) => ({ move: 'take', args: [n] })),
  endIf: ({ state }) => (state.stones === 0 ? { winners: [state.last] } : undefined),
})

/** Broken on purpose: proposes nothing and never ends, so a playout gets stuck. */
const noMoves = defineGame({
  name: 'No Moves',
  players: { min: 2, max: 2 },
  setup: () => ({}),
  moves: { wait: () => {} },
  candidates: () => [],
})

/** Endless: a move is always legal and the game never ends. */
const endless = defineGame({
  name: 'Endless',
  players: { min: 2, max: 2 },
  setup: () => ({ n: 0 }),
  moves: { tick: ({ state }) => void state.n++ },
  candidates: () => [{ move: 'tick', args: [] }],
})

describe('playRandomGame', () => {
  it('plays Take Away to the end for many seeds', () => {
    for (let seed = 0; seed < 50; seed++) {
      const { game, outcome } = playRandomGame(takeAway, { numPlayers: 2, seed })
      expect(outcome).toBe('finished')
      expect(game.result?.winners).toHaveLength(1)
      expect(game.state.stones).toBe(0)
    }
  })

  it('is deterministic and its log replays', () => {
    const a = playRandomGame(takeAway, { numPlayers: 2, seed: 'fuzz' })
    const b = playRandomGame(takeAway, { numPlayers: 2, seed: 'fuzz' })
    expect(a.game.log).toEqual(b.game.log)
    const again = replay(takeAway, { numPlayers: 2, seed: 'fuzz', log: a.game.log })
    expect(again.state).toEqual(a.game.state)
    expect(again.result).toEqual(a.game.result)
  })

  it('different seeds can give different playouts', () => {
    const logs = new Set(
      Array.from({ length: 10 }, (_, seed) => JSON.stringify(playRandomGame(takeAway, { numPlayers: 2, seed }).game.log)),
    )
    expect(logs.size).toBeGreaterThan(1)
  })

  it('reports stuck when there are no legal moves', () => {
    const { game, outcome } = playRandomGame(noMoves, { numPlayers: 2, seed: 1 })
    expect(outcome).toBe('stuck')
    expect(game.log).toHaveLength(0)
  })

  it('honours maxMoves', () => {
    const { game, outcome } = playRandomGame(endless, { numPlayers: 2, seed: 1, maxMoves: 7 })
    expect(outcome).toBe('max-moves')
    expect(game.log).toHaveLength(7)
  })

  it('defaults to a 10,000 move limit', () => {
    const { game, outcome } = playRandomGame(endless, { numPlayers: 2, seed: 1 })
    expect(outcome).toBe('max-moves')
    expect(game.log).toHaveLength(10_000)
  })

  it('rejects an invalid maxMoves', () => {
    expect(() => playRandomGame(endless, { numPlayers: 2, seed: 1, maxMoves: -1 })).toThrow(RangeError)
    expect(() => playRandomGame(endless, { numPlayers: 2, seed: 1, maxMoves: 1.5 })).toThrow(RangeError)
  })

  it('throws the clear error when the game has no candidates', () => {
    const { candidates: _omit, ...bare } = takeAway
    expect(() => playRandomGame(bare, { numPlayers: 2, seed: 1 })).toThrow(/candidates/)
  })

  it('accepts games that define playerView and returns a game with views', () => {
    const hidden = defineGame({
      ...takeAway,
      playerView: (state) => ({ stones: state.stones }),
    })
    const { game, outcome } = playRandomGame(hidden, { numPlayers: 2, seed: 4 })
    expect(outcome).toBe('finished')
    expect(game.view(0).state).toEqual({ stones: 0 })
  })
})
