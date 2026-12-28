import { describe, expect, it } from 'vitest'
import { createGame, playRandomGame, replay, type Card } from '@couchpotatoes/engine'
import { crazyEights, type CrazyEightsState } from '../src/index.js'

const c = (rank: Card['rank'], suit: Card['suit']): Card => ({ rank, suit })

/** A game whose state is overwritten so tests can set up exact situations. */
function rigged(patch: Partial<CrazyEightsState>, numPlayers = 2) {
  const def = {
    ...crazyEights,
    setup: (ctx: Parameters<typeof crazyEights.setup>[0]) => ({ ...crazyEights.setup(ctx), ...patch }),
  }
  return createGame(def, { numPlayers, seed: 1 })
}

describe('setup', () => {
  it('deals 7 cards to each of 2 players and 5 to each of 3 or 4, and flips one starter', () => {
    for (const [players, each] of [[2, 7], [3, 5], [4, 5]] as const) {
      const { state } = createGame(crazyEights, { numPlayers: players, seed: 'deal' })
      expect(state.hands.map((h) => h.length)).toEqual(Array(players).fill(each))
      expect(state.discard).toHaveLength(1)
      expect(state.activeSuit).toBe(state.discard[0]!.suit)
      expect(state.stock.length + players * each + 1).toBe(52)
    }
  })

  it('is deterministic for a seed', () => {
    const a = createGame(crazyEights, { numPlayers: 3, seed: 's' }).state
    expect(createGame(crazyEights, { numPlayers: 3, seed: 's' }).state).toEqual(a)
  })
})

describe('play', () => {
  const base = { discard: [c(5, 'hearts')], activeSuit: 'hearts' as const, stock: [c(2, 'clubs')] }

  it('accepts a card matching the suit or the rank, and passes the turn', () => {
    const g = rigged({ ...base, hands: [[c(9, 'hearts'), c(5, 'spades')], [c(3, 'clubs')]] })
    expect(g.move('play', 0)).toEqual({ ok: true })
    expect(g.state.discard.at(-1)).toEqual(c(9, 'hearts'))
    expect(g.currentPlayer).toBe(1)
    const g2 = rigged({ ...base, hands: [[c(9, 'hearts'), c(5, 'spades')], [c(3, 'clubs')]] })
    expect(g2.move('play', 1)).toEqual({ ok: true })
    expect(g2.state.activeSuit).toBe('spades')
  })

  it('rejects a card that matches neither, leaving no trace', () => {
    const g = rigged({ ...base, hands: [[c(9, 'clubs'), c(1, 'hearts')], [c(3, 'clubs')]] })
    const res = g.move('play', 0)
    expect(res).toEqual({ ok: false, reason: expect.stringContaining('does not match') })
    expect([g.currentPlayer, g.log.length]).toEqual([0, 0])
  })

  it('names the top card in words when rejecting, as players hear it', () => {
    const g = rigged({ ...base, discard: [c(12, 'hearts')], hands: [[c(9, 'clubs')], [c(3, 'clubs')]] })
    expect(g.validate('play', 0)).toMatchObject({
      ok: false,
      reason: 'That card does not match the Queen of hearts (suit in play: hearts)',
    })
  })

  it('rejects an index outside the hand', () => {
    const g = rigged({ ...base, hands: [[c(9, 'hearts')], [c(3, 'clubs')]] })
    expect(g.validate('play', 5).ok).toBe(false)
    expect(g.validate('play', -1).ok).toBe(false)
    expect(g.validate('play', 0.5).ok).toBe(false)
  })

  it('lets an 8 be played on anything but requires a suit, which becomes active', () => {
    const g = rigged({ ...base, hands: [[c(8, 'clubs'), c(1, 'hearts')], [c(3, 'clubs')]] })
    expect(g.validate('play', 0)).toEqual({ ok: false, reason: expect.stringContaining('choose a suit') })
    expect(g.validate('play', 0, 'stars' as never).ok).toBe(false)
    expect(g.move('play', 0, 'diamonds')).toEqual({ ok: true })
    expect(g.state.activeSuit).toBe('diamonds')
    expect(g.state.discard.at(-1)).toEqual(c(8, 'clubs'))
  })

  it('matches the declared suit after an 8, not the 8’s own suit', () => {
    const g = rigged({
      discard: [c(8, 'clubs')],
      activeSuit: 'diamonds',
      stock: [],
      hands: [[c(4, 'clubs'), c(4, 'diamonds')], [c(3, 'clubs')]],
    })
    expect(g.validate('play', 0).ok).toBe(false)
    expect(g.validate('play', 1).ok).toBe(true)
  })
})

describe('draw and pass', () => {
  it('only allows drawing when you have no playable card', () => {
    const g = rigged({
      discard: [c(5, 'hearts')], activeSuit: 'hearts', stock: [c(2, 'clubs')],
      hands: [[c(9, 'hearts')], [c(3, 'clubs')]],
    })
    expect(g.validate('draw')).toEqual({ ok: false, reason: expect.stringContaining('playable') })
  })

  it('draws one card from the stock and ends the turn', () => {
    const g = rigged({
      discard: [c(5, 'hearts')], activeSuit: 'hearts', stock: [c(2, 'clubs'), c(9, 'clubs')],
      hands: [[c(9, 'spades')], [c(3, 'clubs')]],
    })
    expect(g.move('draw')).toEqual({ ok: true })
    expect(g.state.hands[0]).toEqual([c(9, 'spades'), c(9, 'clubs')])
    expect(g.state.stock).toEqual([c(2, 'clubs')])
    expect(g.currentPlayer).toBe(1)
  })

  it('keeps the turn when the drawn card fits, and ends it once that card is played', () => {
    const g = rigged({
      discard: [c(5, 'hearts')], activeSuit: 'hearts', stock: [c(2, 'clubs'), c(7, 'hearts')],
      hands: [[c(9, 'spades'), c(4, 'spades')], [c(3, 'clubs')]],
    })
    expect(g.move('draw')).toEqual({ ok: true })
    expect(g.currentPlayer).toBe(0)
    expect(g.validate('draw').ok).toBe(false)
    expect(g.validate('pass').ok).toBe(false)
    expect(g.legalMoves().every((m) => m.move === 'play')).toBe(true)
    expect(g.move('play', 2)).toEqual({ ok: true })
    expect(g.currentPlayer).toBe(1)
    expect(g.state.discard.at(-1)).toEqual(c(7, 'hearts'))
  })

  it('ends the turn on a play, and a rejected play does not end it', () => {
    const g = rigged({
      discard: [c(5, 'hearts')], activeSuit: 'hearts', stock: [c(2, 'clubs')],
      hands: [[c(9, 'hearts'), c(4, 'spades')], [c(3, 'clubs')]],
    })
    expect(g.move('play', 1).ok).toBe(false)
    expect(g.currentPlayer).toBe(0)
    expect(g.move('play', 0)).toEqual({ ok: true })
    expect(g.currentPlayer).toBe(1)
  })

  it('recycles the discard pile (keeping the top card) when the stock runs out', () => {
    const g = rigged({
      discard: [c(2, 'clubs'), c(3, 'clubs'), c(5, 'hearts')], activeSuit: 'hearts', stock: [],
      hands: [[c(9, 'spades')], [c(3, 'diamonds')]],
    })
    expect(g.move('draw')).toEqual({ ok: true })
    const s = g.state
    expect(s.discard).toEqual([c(5, 'hearts')])
    expect(s.hands[0]).toHaveLength(2)
    expect(s.stock).toHaveLength(1)
  })

  it('may pass only when nothing can be drawn and nothing can be played', () => {
    const stuck = {
      discard: [c(5, 'hearts')], activeSuit: 'hearts' as const, stock: [],
      hands: [[c(9, 'spades')], [c(3, 'clubs'), c(4, 'clubs')]],
    }
    const g = rigged(stuck)
    expect(g.validate('draw').ok).toBe(false)
    expect(g.move('pass')).toEqual({ ok: true })
    expect(rigged({ ...stuck, stock: [c(2, 'clubs')] }).validate('pass').ok).toBe(false)
  })
})

describe('ending', () => {
  it('the first player to empty their hand wins', () => {
    const g = rigged({
      discard: [c(5, 'hearts')], activeSuit: 'hearts', stock: [],
      hands: [[c(9, 'hearts')], [c(3, 'clubs'), c(4, 'clubs')]],
    })
    g.move('play', 0)
    expect(g.result).toEqual({ winners: [0] })
    expect(g.validate('draw').ok).toBe(false)
  })

  it('ends a deadlock in favour of the smallest hand(s)', () => {
    const g = rigged({
      discard: [c(5, 'hearts')], activeSuit: 'hearts', stock: [],
      hands: [[c(9, 'spades')], [c(3, 'clubs'), c(4, 'clubs')]],
    })
    g.move('pass')
    expect(g.result).toEqual({ winners: [0] })
  })
})

describe('legalMoves', () => {
  it('lists plays (one per suit for an 8) and draw/pass only when allowed', () => {
    const g = rigged({
      discard: [c(5, 'hearts')], activeSuit: 'hearts', stock: [c(2, 'clubs')],
      hands: [[c(8, 'clubs'), c(9, 'hearts'), c(9, 'spades')], [c(3, 'clubs')]],
    })
    const moves = g.legalMoves()
    expect(moves.filter((m) => m.move === 'play' && m.args[0] === 0)).toHaveLength(4)
    expect(moves.filter((m) => m.move === 'play' && m.args[0] === 1)).toHaveLength(1)
    expect(moves.some((m) => m.args[0] === 2)).toBe(false)
    expect(moves.some((m) => m.move === 'draw' || m.move === 'pass')).toBe(false)
  })

  it('offers draw when the player is stuck', () => {
    const g = rigged({
      discard: [c(5, 'hearts')], activeSuit: 'hearts', stock: [c(2, 'clubs')],
      hands: [[c(9, 'spades')], [c(3, 'clubs')]],
    })
    expect(g.legalMoves()).toEqual([{ move: 'draw', args: [] }])
  })
})

describe('player view', () => {
  it('shows a seat its own hand and only counts for the other hands and the stock', () => {
    const game = createGame(crazyEights, { numPlayers: 3, seed: 'view' })
    const { state } = game
    const v0 = game.view(0).state
    expect(v0.hands[0]).toEqual(state.hands[0])
    expect(v0.hands[1]).toBeNull()
    expect(v0.hands[2]).toBeNull()
    expect(v0.handSizes).toEqual([5, 5, 5])
    expect(v0.stockCount).toBe(state.stock.length)
    expect(v0.discard).toEqual(state.discard)
    expect(game.view(2).state.hands).toEqual([null, null, state.hands[2]])
  })

  it('never leaks opponents\' cards or the stock order anywhere in the view', () => {
    const game = createGame(crazyEights, { numPlayers: 2, seed: 'leak' })
    const json = JSON.stringify(game.view(0))
    for (const card of [...game.state.hands[1]!, ...game.state.stock]) {
      expect(json).not.toContain(JSON.stringify(card))
    }
    expect(game.view(0)).not.toHaveProperty('seed')
  })

  it('does not change the real state and tracks hand sizes through play', () => {
    const game = rigged({ hands: [[c(5, 'hearts'), c(9, 'clubs')], [c(2, 'spades')]], discard: [c(7, 'hearts')], activeSuit: 'hearts' })
    const before = structuredClone(game.state)
    game.view(1)
    expect(game.state).toEqual(before)
    game.move('play', 0)
    expect(game.view(1).state.handSizes).toEqual([1, 1])
    expect(game.view(1).state.discard.at(-1)).toEqual(c(5, 'hearts'))
  })
})

describe('full games', () => {
  it('always terminates with a winner and conserves all 52 cards', () => {
    for (let seed = 0; seed < 100; seed++) {
      const numPlayers = 2 + (seed % 3)
      const { game, outcome } = playRandomGame(crazyEights, { numPlayers, seed })
      expect(outcome, `seed ${seed}, ${numPlayers} players`).toBe('finished')
      expect(game.result?.winners.length).toBeGreaterThan(0)
      const s = game.state
      expect(s.stock.length + s.discard.length + s.hands.flat().length).toBe(52)
    }
  })

  it('replays exactly from the seed and log', () => {
    const options = { numPlayers: 3, seed: 7 }
    const { game, outcome } = playRandomGame(crazyEights, options)
    expect(outcome).toBe('finished')
    const again = replay(crazyEights, { ...options, log: game.log })
    expect(again.state).toEqual(game.state)
    expect(again.result).toEqual(game.result)
  })
})
