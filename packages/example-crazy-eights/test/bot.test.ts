import { describe, expect, it } from 'vitest'
import { createGame, createRandom, type Card, type MoveCall } from '@couchpotatoes/engine'
import { chooseCrazyEightsMove, crazyEights, runTournament, strategies, type CrazyEightsView } from '../src/index.js'

const c = (rank: Card['rank'], suit: Card['suit']): Card => ({ rank, suit })
const play = (index: number, suit?: string): MoveCall => ({ move: 'play', args: suit ? [index, suit] : [index] })
const view = (hand: Card[], top: Card, activeSuit = top.suit): CrazyEightsView => ({
  hands: [hand, null],
  handSizes: [hand.length, 5],
  stockCount: 10,
  discard: [top],
  activeSuit,
})
const SUITS = ['clubs', 'diamonds', 'hearts', 'spades']
const DRAW: MoveCall = { move: 'draw', args: [] }

describe('chooseCrazyEightsMove', () => {
  it('draws when nothing can be played', () => {
    expect(chooseCrazyEightsMove(view([c(2, 'clubs')], c(5, 'hearts')), 0, [DRAW, { move: 'pass', args: [] }])).toEqual(DRAW)
  })

  it('keeps an 8 back while an ordinary card fits', () => {
    const v = view([c(8, 'spades'), c(3, 'hearts')], c(5, 'hearts'))
    const legal = [play(0, 'clubs'), play(1)]
    expect(chooseCrazyEightsMove(v, 0, legal)).toEqual(play(1))
  })

  it('plays from the suit it holds most of', () => {
    const v = view([c(9, 'hearts'), c(4, 'spades'), c(6, 'spades'), c(2, 'spades')], c(5, 'hearts'), 'hearts')
    const legal = [play(0), play(1)]
    expect(chooseCrazyEightsMove({ ...v, discard: [c(4, 'hearts')] }, 0, legal)).toEqual(play(1))
  })

  it('calls the suit it holds most of after an 8', () => {
    const v = view([c(8, 'clubs'), c(2, 'diamonds'), c(7, 'diamonds'), c(9, 'hearts')], c(5, 'spades'))
    const legal = SUITS.map((s) => play(0, s))
    expect(chooseCrazyEightsMove(v, 0, legal)).toEqual(play(0, 'diamonds'))
  })
})

describe('as a player', () => {
  it('only ever makes legal moves and beats a random player most of the time', () => {
    let wins = 0
    const games = 200
    const random = createRandom('opponent')
    for (let i = 0; i < games; i++) {
      const smartSeat = i % 2
      const game = createGame(crazyEights, { numPlayers: 2, seed: `bot-${i}` })
      for (let moves = 0; !game.result && moves < 2000; moves++) {
        const legal = game.legalMoves()
        if (legal.length === 0) break
        const seat = game.currentPlayer
        const call =
          seat === smartSeat
            ? chooseCrazyEightsMove(game.view(seat).state as CrazyEightsView, seat, legal)
            : random.pick(legal)
        expect(legal).toContainEqual(call)
        game.move(call.move as 'draw', ...(call.args as []))
      }
      expect(game.result).toBeDefined()
      if (game.result!.winners.includes(smartSeat) && game.result!.winners.length === 1) wins++
    }
    expect(wins / games).toBeGreaterThan(0.58)
  }, 30_000)
})

describe('runTournament', () => {
  it('is deterministic for a seed and the bot beats random', () => {
    const first = runTournament(strategies.bot!, strategies.random!, 60, 'repeat')
    expect(runTournament(strategies.bot!, strategies.random!, 60, 'repeat')).toEqual(first)
    expect(first.wins.a + first.wins.b + first.other).toBe(60)
    expect(first.wins.a).toBeGreaterThan(first.wins.b)
  }, 30_000)

  it('counts wins for the strategy, not the seat', () => {
    const swapped = runTournament(strategies.random!, strategies.bot!, 60, 'repeat')
    expect(swapped.wins.b).toBeGreaterThan(swapped.wins.a)
  }, 30_000)
})
