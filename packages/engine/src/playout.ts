import { createRandom } from './random.js'
import { createGame, type Game, type GameDefinition, type GameOptions, type MoveFn, type MoveResult } from './game.js'

export interface PlayoutOptions extends GameOptions {
  /** Stop after this many moves. Defaults to 10,000. */
  maxMoves?: number
}

export interface Playout<S, M extends Record<string, MoveFn<S>>, V = never> {
  game: Game<S, M, V>
  /** `finished`: the game ended. `stuck`: no legal moves. `max-moves`: hit the limit. */
  outcome: 'finished' | 'stuck' | 'max-moves'
}

/**
 * Play a game to the end by picking uniformly among `legalMoves()`. Handy for fuzzing
 * rules and checking that a game always terminates. The same seed gives the same playout,
 * and `game.log` can be passed to `replay()`. Requires the game to define `candidates`.
 */
export function playRandomGame<S, M extends Record<string, MoveFn<S>>, V = never>(
  def: GameDefinition<S, M, V>,
  options: PlayoutOptions,
): Playout<S, M, V> {
  const { maxMoves = 10_000, ...gameOptions } = options
  if (!Number.isInteger(maxMoves) || maxMoves < 0) {
    throw new RangeError(`maxMoves must be a non-negative integer, got ${maxMoves}`)
  }
  const game = createGame(def, gameOptions)
  // A separate stream, so choosing moves never disturbs the game's own randomness.
  const chooser = createRandom(`${options.seed}:playout`)
  const move = game.move as (name: string, ...args: unknown[]) => MoveResult

  for (let made = 0; ; made++) {
    const legal = game.legalMoves() // throws a clear error without `candidates`
    if (game.result) return { game, outcome: 'finished' }
    if (legal.length === 0) return { game, outcome: 'stuck' }
    if (made >= maxMoves) return { game, outcome: 'max-moves' }
    const choice = chooser.pick(legal)
    const res = move(choice.move, ...choice.args)
    if (!res.ok) throw new Error(`legalMoves() returned a move that failed: ${choice.move} (${res.reason})`)
  }
}
