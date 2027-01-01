import { createGame, createRandom, type MoveCall, type Random } from '@couchpotatoes/engine'
import { chooseCrazyEightsMove } from './bot.js'
import { crazyEights, type CrazyEightsView } from './crazy-eights.js'

/** A strategy sees only its own view, the legal moves and a seeded random source. */
export type Strategy = (view: CrazyEightsView, seat: number, legal: readonly MoveCall[], random: Random) => MoveCall

/** The strategies the tournament script can name. Add yours here to pit it against the others. */
export const strategies: Record<string, Strategy> = {
  bot: (view, seat, legal) => chooseCrazyEightsMove(view, seat, legal),
  random: (_view, _seat, legal, random) => random.pick(legal),
}

export interface TournamentResult {
  games: number
  /** Games won outright by strategy `a` and by `b`. */
  wins: { a: number; b: number }
  /** Games with no single winner, or that hit the move limit. */
  other: number
}

/**
 * Play `games` two-player games between strategies `a` and `b`, swapping who sits first each game.
 * The same `seed` always gives the same result.
 */
export function runTournament(a: Strategy, b: Strategy, games: number, seed = 'tournament'): TournamentResult {
  const result: TournamentResult = { games, wins: { a: 0, b: 0 }, other: 0 }
  const random = createRandom(`${seed}/strategies`)
  for (let i = 0; i < games; i++) {
    const seatOfA = i % 2
    const game = createGame(crazyEights, { numPlayers: 2, seed: `${seed}/${i}` })
    for (let moves = 0; !game.result && moves < 2000; moves++) {
      const legal = game.legalMoves()
      if (legal.length === 0) break
      const seat = game.currentPlayer
      const strategy = seat === seatOfA ? a : b
      const call = strategy(game.view(seat).state as CrazyEightsView, seat, legal, random)
      game.move(call.move as 'draw', ...(call.args as []))
    }
    const winners = game.result?.winners ?? []
    if (winners.length !== 1) result.other++
    else if (winners[0] === seatOfA) result.wins.a++
    else result.wins.b++
  }
  return result
}
