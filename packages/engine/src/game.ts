/**
 * Core game definition and runtime.
 *
 * This is an initial skeleton. The state model (#1), turns and phases (#2) and
 * move validation (#4) are still open RFCs, so expect these APIs to change.
 */
import { createRandom, type Random } from './random.js'

/** Returned from a move to reject it. The state is left untouched. */
export interface InvalidMove {
  readonly invalid: true
  readonly reason: string
  /** Optional stable, machine-readable identifier, e.g. `'not-your-turn'`. */
  readonly code?: string
}

/**
 * Reject a move with a human-readable reason and, optionally, a stable `code`
 * that UIs and bots can branch on without parsing the reason text.
 */
export function invalid(reason: string, code?: string): InvalidMove {
  return code === undefined ? { invalid: true, reason } : { invalid: true, reason, code }
}

function isInvalid(value: unknown): value is InvalidMove {
  return typeof value === 'object' && value !== null && (value as InvalidMove).invalid === true
}

export interface MoveContext<S> {
  /** A working copy of the state. Mutate it freely; it is committed only if the move succeeds. */
  state: S
  /** Seat index of the player making the move (0-based). */
  player: number
  numPlayers: number
  random: Random
  /**
   * End the current turn after this move instead of waiting for `turn.movesPerTurn`.
   * Has no effect if the move is rejected with `invalid()`, or if the move ends the game.
   */
  endTurn(): void
}

export type MoveFn<S> = (ctx: MoveContext<S>, ...args: any[]) => void | InvalidMove

export type MoveArgs<F> = F extends (ctx: never, ...args: infer A) => unknown ? A : never

export interface GameResult {
  /** Winning seats. Empty for a draw. */
  winners: number[]
}

export type TurnOrderFn<S> = (
  state: S,
  ctx: { currentPlayer: number; numPlayers: number; turn: number },
) => number

export interface TurnConfig {
  /**
   * Who plays next. `'clockwise'` (default) and `'counterclockwise'` rotate by seat; a function
   * returns the next seat for dynamic orders such as skips and reversals. It is called when a
   * turn ends (not when the game ends) with the post-move working state, which it may update
   * (for example to clear a skip flag); changes are committed with the move. Returning anything
   * but an integer seat in `[0, numPlayers)` throws a `RangeError` and the move is not committed.
   */
  order?: 'clockwise' | 'counterclockwise' | TurnOrderFn<any>
  /**
   * Moves each player makes before the turn passes. Defaults to 1. Use `Infinity` for
   * open-ended turns that a move ends itself by calling `endTurn()`.
   */
  movesPerTurn?: number
}

/** One named section of a game with its own rules. See `GameDefinition.phases`. */
export interface PhaseConfig<S> {
  /** Moves allowed in this phase. Any other move is rejected with code `'wrong-phase'`. Defaults to every move. */
  moves?: readonly string[]
  /** Turn settings for this phase, overriding the game-level `turn` field by field. */
  turn?: TurnConfig
  /** Checked after every successful move that leaves the game running. Return true to leave this phase. */
  endIf?(ctx: { state: S; numPlayers: number }): boolean
  /**
   * The phase to enter when this one ends: a phase name, or a function of the post-move state.
   * Defaults to the next phase in declaration order; the last phase has no successor, so the
   * game stays in it. Naming an unknown phase throws a `RangeError`.
   */
  next?: string | ((state: S) => string)
}

/** A move name plus the arguments to call it with. */
export interface MoveCall {
  move: string
  args: unknown[]
}

export interface GameDefinition<S, M extends Record<string, MoveFn<S>>, V = never> {
  name: string
  players: { min: number; max: number }
  setup(ctx: { numPlayers: number; random: Random }): S
  moves: M
  turn?: TurnConfig
  /**
   * Optional named phases, such as `setup`, `play` and `scoring`. The game starts in the first
   * one. A phase that ends (see `PhaseConfig.endIf`) also ends the current turn, passing it on
   * with the outgoing phase's turn order, and the next phase's rules apply from then on. Games
   * without phases behave exactly as if every move were always allowed.
   */
  phases?: Record<string, PhaseConfig<S>>
  /**
   * Propose every move worth trying for `player` (usually a superset of the legal ones).
   * `legalMoves()` runs each proposal through the move's own validation and keeps the ones
   * that pass, so rules live in one place. Required only if you want `legalMoves()`.
   */
  candidates?(ctx: { state: S; player: number; numPlayers: number }): MoveCall[]
  /**
   * What `player` may see of `state`, e.g. an opponent's hand reduced to a card count.
   * Receives a copy it may mutate or replace. Omit it for perfect-information games,
   * where every player sees the full state. Used by `game.view(player)`.
   */
  playerView?(state: S, player: number): V
  /** Checked after every successful move. Return a result to end the game. */
  endIf?(ctx: { state: S; numPlayers: number }): GameResult | undefined
}

/** Identity function that gives you full type inference for a game definition. */
export function defineGame<S, M extends Record<string, MoveFn<S>>>(
  def: GameDefinition<S, M>,
): GameDefinition<S, M>
export function defineGame<S, M extends Record<string, MoveFn<S>>, V>(
  def: GameDefinition<S, M, V> & { playerView: (state: S, player: number) => V },
): GameDefinition<S, M, V>
export function defineGame(def: GameDefinition<any, any, any>): GameDefinition<any, any, any> {
  return def
}

export interface LogEntry {
  player: number
  move: string
  args: unknown[]
}

/** `code` is `'game-over'` / `'unknown-move'` for engine rejections, or whatever the move passed to `invalid()`. */
export type MoveFailure = { ok: false; reason: string; code?: string }
export type MoveResult = { ok: true } | MoveFailure

export interface GameOptions {
  numPlayers: number
  seed: number | string
}

/** `V` is the game's `playerView` result type; `never` (the default) means the full state `S`. */
export type ViewState<S, V> = [V] extends [never] ? S : V

/** What one player is allowed to know about a game right now. */
export interface PlayerView<T> {
  /** The game's `playerView(state, player)`, or the full state if it defines none. */
  state: T
  currentPlayer: number
  turn: number
  /** Current phase name; `undefined` for games without `phases`. */
  phase: string | undefined
  numPlayers: number
  log: LogEntry[]
  result: GameResult | undefined
  /** Present only once the game is over, so seed + `log` replays the finished game. Never revealed mid-game. */
  seed?: number | string
}

export interface Game<S, M extends Record<string, MoveFn<S>>, V = never> {
  /** A copy of the current state. Mutating it does not affect the game. */
  readonly state: S
  readonly currentPlayer: number
  /** Turn number, starting at 1. */
  readonly turn: number
  /** Name of the current phase; `undefined` for games without `phases`. */
  readonly phase: string | undefined
  readonly numPlayers: number
  /** Every successful move, in order. Together with the seed, this replays the game exactly. */
  readonly log: readonly LogEntry[]
  readonly result: GameResult | undefined
  /**
   * Dry-run a move as the current player: reports whether `move()` would accept it,
   * without changing the state, turn, log or random sequence.
   */
  validate<K extends keyof M & string>(name: K, ...args: MoveArgs<M[K]>): MoveResult
  /**
   * Every legal move for the current player, in the order `candidates` proposed them.
   * Empty once the game is over. Throws if the game definition has no `candidates`.
   */
  legalMoves(): MoveCall[]
  /**
   * What `player` may see: their filtered state plus the public info a client needs.
   * The seed and random state are never included while the game is in progress; once it
   * is over the seed is included so seed + log replays the game.
   */
  view(player: number): PlayerView<ViewState<S, V>>
  /** Make a move as the current player. */
  move<K extends keyof M & string>(name: K, ...args: MoveArgs<M[K]>): MoveResult
}

export function createGame<S, M extends Record<string, MoveFn<S>>, V = never>(
  def: GameDefinition<S, M, V>,
  options: GameOptions,
): Game<S, M, V> {
  const { numPlayers, seed } = options
  if (!Number.isInteger(numPlayers) || numPlayers < def.players.min || numPlayers > def.players.max) {
    throw new RangeError(`${def.name} needs ${def.players.min}-${def.players.max} players, got ${numPlayers}`)
  }

  const phases = def.phases
  const phaseNames = phases ? Object.keys(phases) : []
  if (phases && phaseNames.length === 0) throw new RangeError('phases must define at least one phase')
  const turnConfig = (phase: string | undefined): { movesPerTurn: number; order: TurnConfig['order'] } => {
    const cfg = { ...def.turn, ...(phase === undefined ? undefined : phases![phase]!.turn) }
    return { movesPerTurn: cfg.movesPerTurn ?? 1, order: cfg.order }
  }
  for (const name of [undefined, ...phaseNames]) {
    const { movesPerTurn } = turnConfig(name)
    if (movesPerTurn !== Infinity && (!Number.isInteger(movesPerTurn) || movesPerTurn < 1)) {
      throw new RangeError(`turn.movesPerTurn must be a positive integer or Infinity, got ${movesPerTurn}`)
    }
  }
  for (const name of phaseNames) {
    const unknown = phases![name]!.moves?.find((m) => !Object.hasOwn(def.moves, m))
    if (unknown !== undefined) throw new RangeError(`phase "${name}" allows unknown move "${unknown}"`)
    const next = phases![name]!.next
    if (typeof next === 'string' && !Object.hasOwn(phases!, next)) {
      throw new RangeError(`phase "${name}" has unknown next phase "${next}"`)
    }
  }

  let rngState = createRandom(seed).getState()
  const setupRandom = createRandom(seed, rngState)
  let state = def.setup({ numPlayers, random: setupRandom })
  rngState = setupRandom.getState()

  let currentPlayer = 0
  let turn = 1
  let phase: string | undefined = phaseNames[0]
  let movesThisTurn = 0
  let result: GameResult | undefined
  const log: LogEntry[] = []

  const fail = (reason: string, code?: string): MoveFailure =>
    code === undefined ? { ok: false, reason } : { ok: false, reason, code }

  /** Run a move against copies of the state and random sequence; commits nothing. */
  const attempt = (
    name: string,
    args: unknown[],
  ): { ok: true; draft: S; random: Random; endTurn: boolean } | MoveFailure => {
    if (result) return fail('The game is over', 'game-over')
    if (!Object.hasOwn(def.moves, name)) return fail(`Unknown move "${name}"`, 'unknown-move')
    const allowed = phase === undefined ? undefined : phases![phase]!.moves
    if (phase !== undefined && allowed && !allowed.includes(name)) {
      return fail(`Move "${name}" is not allowed in phase "${phase}"`, 'wrong-phase')
    }
    const moveFn = def.moves[name] as MoveFn<S>
    const draft = structuredClone(state)
    const random = createRandom(seed, rngState)
    let endTurn = false
    const outcome = moveFn(
      { state: draft, player: currentPlayer, numPlayers, random, endTurn: () => { endTurn = true } },
      ...structuredClone(args),
    )
    if (isInvalid(outcome)) return fail(outcome.reason, outcome.code)
    return { ok: true, draft, random, endTurn }
  }

  return {
    get state() { return structuredClone(state) },
    get currentPlayer() { return currentPlayer },
    get turn() { return turn },
    get phase() { return phase },
    get numPlayers() { return numPlayers },
    get log() { return log.map((e) => ({ ...e, args: structuredClone(e.args) })) },
    get result() { return result && { winners: [...result.winners] } },

    validate(name, ...args) {
      const outcome = attempt(name, args)
      return outcome.ok ? { ok: true } : outcome
    },

    legalMoves() {
      if (!def.candidates) throw new Error(`${def.name} does not define \`candidates\`, so its legal moves cannot be listed`)
      if (result) return []
      const proposals = def.candidates({ state: structuredClone(state), player: currentPlayer, numPlayers })
      return proposals
        .filter((c) => attempt(c.move, c.args).ok)
        .map((c) => ({ move: c.move, args: structuredClone(c.args) }))
    },

    view(player) {
      if (!Number.isInteger(player) || player < 0 || player >= numPlayers) {
        throw new RangeError(`player must be a seat from 0 to ${numPlayers - 1}, got ${player}`)
      }
      const copy = structuredClone(state)
      const view: PlayerView<ViewState<S, V>> = {
        state: def.playerView ? (def.playerView(copy, player) as ViewState<S, V>) : (copy as unknown as ViewState<S, V>),
        currentPlayer,
        turn,
        phase,
        numPlayers,
        log: log.map((e) => ({ ...e, args: structuredClone(e.args) })),
        result: result && { winners: [...result.winners] },
      }
      if (result) view.seed = seed
      return view
    },

    move(name, ...args) {
      const outcome = attempt(name, args)
      if (!outcome.ok) return outcome
      const { draft, random, endTurn } = outcome

      const nextResult = def.endIf?.({ state: structuredClone(draft), numPlayers })
      const { movesPerTurn, order } = turnConfig(phase)
      let nextPhase = phase
      if (phase !== undefined && !nextResult && phases![phase]!.endIf?.({ state: structuredClone(draft), numPlayers })) {
        const next = phases![phase]!.next
        const target = typeof next === 'function' ? next(structuredClone(draft)) : next ?? phaseNames[phaseNames.indexOf(phase) + 1] ?? phase
        if (!Object.hasOwn(phases!, target)) throw new RangeError(`phase "${phase}" has unknown next phase "${target}"`)
        nextPhase = target
      }
      const turnEnds = !nextResult && (movesThisTurn + 1 >= movesPerTurn || endTurn || nextPhase !== phase)
      let nextPlayer = currentPlayer
      if (turnEnds) {
        if (typeof order === 'function') {
          nextPlayer = order(draft, { currentPlayer, numPlayers, turn })
          if (!Number.isInteger(nextPlayer) || nextPlayer < 0 || nextPlayer >= numPlayers) {
            throw new RangeError(`turn.order must return a seat in [0, ${numPlayers - 1}], got ${nextPlayer}`)
          }
        } else {
          const step = order === 'counterclockwise' ? -1 : 1
          nextPlayer = (((currentPlayer + step) % numPlayers) + numPlayers) % numPlayers
        }
      }

      state = draft
      rngState = random.getState()
      log.push({ player: currentPlayer, move: name, args: structuredClone(args) })
      result = nextResult
      if (turnEnds) {
        movesThisTurn = 0
        currentPlayer = nextPlayer
        phase = nextPhase
        turn++
      } else if (!result) {
        movesThisTurn++
      }
      return { ok: true }
    },
  }
}

/**
 * Rebuild a game from its seed and move log. Because all randomness is seeded,
 * the result is identical to the original game.
 */
export function replay<S, M extends Record<string, MoveFn<S>>, V = never>(
  def: GameDefinition<S, M, V>,
  options: GameOptions & { log: readonly LogEntry[] },
): Game<S, M, V> {
  const game = createGame(def, options)
  for (const [i, entry] of options.log.entries()) {
    if (entry.player !== game.currentPlayer) {
      throw new Error(`Replay diverged at move ${i}: expected player ${game.currentPlayer}, log says ${entry.player}`)
    }
    const res = (game.move as (name: string, ...args: unknown[]) => MoveResult)(entry.move, ...entry.args)
    if (!res.ok) throw new Error(`Replay failed at move ${i} (${entry.move}): ${res.reason}`)
  }
  return game
}
