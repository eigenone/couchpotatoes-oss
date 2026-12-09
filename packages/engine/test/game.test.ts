import { describe, expect, it } from 'vitest'
import { createGame, defineGame, invalid, replay, standardDeck, type Card, type MoveContext, type TurnConfig, type TurnOrderFn } from '../src/index.js'

/** High Card: everyone draws one card; the highest rank wins (Ace high). Public domain. */
const highCard = defineGame({
  name: 'High Card',
  players: { min: 2, max: 6 },
  setup: ({ numPlayers, random }) => ({
    deck: random.shuffle(standardDeck()),
    hands: Array.from({ length: numPlayers }, () => [] as Card[]),
  }),
  moves: {
    draw: ({ state, player }) => {
      if (state.hands[player]!.length > 0) return invalid('You already drew a card')
      state.hands[player]!.push(state.deck.pop()!)
    },
    peek: ({ state }, index: number) => {
      if (index < 0 || index >= state.deck.length) return invalid('No card there')
    },
  },
  endIf: ({ state }) => {
    if (state.hands.some((h) => h.length === 0)) return undefined
    const value = (c: Card) => (c.rank === 1 ? 14 : c.rank)
    const best = Math.max(...state.hands.map((h) => value(h[0]!)))
    return { winners: state.hands.flatMap((h, seat) => (value(h[0]!) === best ? [seat] : [])) }
  },
})

describe('createGame', () => {
  it('sets up deterministically from the seed', () => {
    const a = createGame(highCard, { numPlayers: 3, seed: 'abc' })
    const b = createGame(highCard, { numPlayers: 3, seed: 'abc' })
    const c = createGame(highCard, { numPlayers: 3, seed: 'xyz' })
    expect(a.state).toEqual(b.state)
    expect(a.state.deck).not.toEqual(c.state.deck)
    expect(a.state.deck).toHaveLength(52)
  })

  it('passes the turn clockwise after each move', () => {
    const g = createGame(highCard, { numPlayers: 3, seed: 1 })
    expect([g.currentPlayer, g.turn]).toEqual([0, 1])
    expect(g.move('draw')).toEqual({ ok: true })
    expect([g.currentPlayer, g.turn]).toEqual([1, 2])
    g.move('draw')
    expect(g.currentPlayer).toBe(2)
  })

  it('supports counterclockwise order and several moves per turn', () => {
    const g = createGame(
      { ...highCard, turn: { order: 'counterclockwise', movesPerTurn: 2 } },
      { numPlayers: 3, seed: 1 },
    )
    g.move('peek', 0)
    expect(g.currentPlayer).toBe(0)
    g.move('peek', 1)
    expect(g.currentPlayer).toBe(2)
  })

  it('rejects invalid moves without changing state, turn or log', () => {
    const g = createGame(highCard, { numPlayers: 2, seed: 1 })
    const before = g.state
    expect(g.move('peek', 99)).toEqual({ ok: false, reason: 'No card there' })
    expect(g.state).toEqual(before)
    expect(g.currentPlayer).toBe(0)
    expect(g.log).toHaveLength(0)
  })

  it('rejects unknown moves', () => {
    const g = createGame(highCard, { numPlayers: 2, seed: 1 })
    // @ts-expect-error: "cheat" is not a move
    expect(g.move('cheat')).toEqual({ ok: false, reason: 'Unknown move "cheat"', code: 'unknown-move' })
  })

  it('ends the game and blocks further moves', () => {
    const g = createGame(highCard, { numPlayers: 2, seed: 'final' })
    g.move('draw')
    expect(g.result).toBeUndefined()
    g.move('draw')
    expect(g.result?.winners.length).toBeGreaterThan(0)
    expect(g.move('peek', 0)).toEqual({ ok: false, reason: 'The game is over', code: 'game-over' })
  })

  it('does not leak internal state', () => {
    const g = createGame(highCard, { numPlayers: 2, seed: 1 })
    const s = g.state
    s.deck.length = 0
    expect(g.state.deck).toHaveLength(52)
  })

  it('validates the player count', () => {
    expect(() => createGame(highCard, { numPlayers: 1, seed: 1 })).toThrow(/2-6 players/)
    expect(() => createGame(highCard, { numPlayers: 7, seed: 1 })).toThrow(RangeError)
  })
})

describe('replay', () => {
  it('reproduces a game exactly from its seed and log', () => {
    const original = createGame(highCard, { numPlayers: 4, seed: 2026 })
    for (let i = 0; i < 4; i++) original.move('draw')
    const copy = replay(highCard, { numPlayers: 4, seed: 2026, log: original.log })
    expect(copy.state).toEqual(original.state)
    expect(copy.result).toEqual(original.result)
  })

  it('reports where a tampered log diverges', () => {
    expect(() =>
      replay(highCard, { numPlayers: 2, seed: 1, log: [{ player: 1, move: 'draw', args: [] }] }),
    ).toThrow(/diverged at move 0/)
  })
})

/** Take-away: players alternate removing 1-3 stones; whoever takes the last stone wins. */
const takeAway = defineGame({
  name: 'Take Away',
  players: { min: 2, max: 2 },
  setup: () => ({ stones: 5 }),
  moves: {
    take: ({ state }, n: number) => {
      if (!Number.isInteger(n) || n < 1 || n > 3) return invalid('Take 1, 2 or 3 stones')
      if (n > state.stones) return invalid(`Only ${state.stones} stones left`)
      state.stones -= n
    },
  },
  candidates: () => [1, 2, 3].map((n) => ({ move: 'take', args: [n] })),
  endIf: ({ state, numPlayers }) => (state.stones === 0 ? { winners: [numPlayers - 1] } : undefined),
})

describe('validate', () => {
  it('reports whether a move would be accepted without changing anything', () => {
    const g = createGame(takeAway, { numPlayers: 2, seed: 1 })
    expect(g.validate('take', 2)).toEqual({ ok: true })
    expect(g.validate('take', 4)).toEqual({ ok: false, reason: 'Take 1, 2 or 3 stones' })
    expect(g.state).toEqual({ stones: 5 })
    expect([g.currentPlayer, g.turn, g.log]).toEqual([0, 1, []])
  })

  it('does not consume the random sequence', () => {
    const a = createGame(highCard, { numPlayers: 2, seed: 7 })
    const b = createGame(highCard, { numPlayers: 2, seed: 7 })
    a.validate('draw')
    a.move('draw')
    b.move('draw')
    expect(a.state).toEqual(b.state)
  })

  it('rejects unknown moves and moves after the game is over', () => {
    const g = createGame(takeAway, { numPlayers: 2, seed: 1 })
    expect(g.validate('nope' as 'take', 1)).toEqual({ ok: false, reason: 'Unknown move "nope"', code: 'unknown-move' })
    g.move('take', 3)
    g.move('take', 2)
    expect(g.validate('take', 1)).toEqual({ ok: false, reason: 'The game is over', code: 'game-over' })
  })
})

describe('error codes', () => {
  const coded = defineGame({
    name: 'Coded',
    players: { min: 1, max: 2 },
    setup: () => ({}),
    moves: {
      plain: () => invalid('Nope'),
      tagged: () => invalid('Not allowed right now', 'not-allowed'),
    },
  })

  it('passes a move\'s code through move() and validate()', () => {
    const g = createGame(coded, { numPlayers: 1, seed: 1 })
    expect(g.move('tagged')).toEqual({ ok: false, reason: 'Not allowed right now', code: 'not-allowed' })
    expect(g.validate('tagged')).toEqual({ ok: false, reason: 'Not allowed right now', code: 'not-allowed' })
  })

  it('omits the code when a move does not give one', () => {
    const g = createGame(coded, { numPlayers: 1, seed: 1 })
    const res = g.move('plain')
    expect(res).toEqual({ ok: false, reason: 'Nope' })
    expect('code' in res).toBe(false)
  })
})

describe('legalMoves', () => {
  it('lists only the candidates that pass validation', () => {
    const g = createGame(takeAway, { numPlayers: 2, seed: 1 })
    expect(g.legalMoves()).toEqual([
      { move: 'take', args: [1] },
      { move: 'take', args: [2] },
      { move: 'take', args: [3] },
    ])
    g.move('take', 3)
    g.move('take', 1) // one stone left
    expect(g.legalMoves()).toEqual([{ move: 'take', args: [1] }])
  })

  it('is empty once the game is over', () => {
    const g = createGame(takeAway, { numPlayers: 2, seed: 1 })
    g.move('take', 3)
    g.move('take', 2)
    expect(g.result).toEqual({ winners: [1] })
    expect(g.legalMoves()).toEqual([])
  })

  it('depends on the current player', () => {
    const g = createGame(
      defineGame({
        ...highCard,
        candidates: ({ state, player }) => (state.hands[player]!.length === 0 ? [{ move: 'draw', args: [] }] : []),
      }),
      { numPlayers: 3, seed: 1 },
    )
    g.move('draw') // seat 0 has drawn; seat 1 has not
    expect(g.currentPlayer).toBe(1)
    expect(g.legalMoves()).toEqual([{ move: 'draw', args: [] }])
  })

  it('does not let callers mutate the proposed arguments or the game', () => {
    const g = createGame(takeAway, { numPlayers: 2, seed: 1 })
    g.legalMoves()[0]!.args.push(99)
    expect(g.legalMoves()[0]!.args).toEqual([1])
  })

  it('throws a clear error when the game has no candidates', () => {
    const g = createGame(highCard, { numPlayers: 2, seed: 1 })
    expect(() => g.legalMoves()).toThrow(/does not define `candidates`/)
  })

  it('always agrees with move(): every legal move is accepted', () => {
    const g = createGame(takeAway, { numPlayers: 2, seed: 1 })
    while (!g.result) {
      const [first] = g.legalMoves()
      expect(g.move(first!.move as 'take', ...(first!.args as [number]))).toEqual({ ok: true })
    }
  })
})


describe('player views', () => {
  /** High Card with hidden information: you see your own hand and only the size of others' hands and the deck. */
  type Hidden = { deck: number; hands: (Card[] | number)[] }
  const hiddenHighCard = defineGame({
    ...highCard,
    playerView: (state, player): Hidden => ({
      deck: state.deck.length,
      hands: state.hands.map((h, seat) => (seat === player ? h : h.length)),
    }),
  })

  it('returns the full state when the game defines no playerView', () => {
    const g = createGame(highCard, { numPlayers: 2, seed: 5 })
    expect(g.view(0).state).toEqual(g.state)
    expect(g.view(1).state).toEqual(g.state)
  })

  it('filters the state per player when playerView is defined', () => {
    const g = createGame(hiddenHighCard, { numPlayers: 3, seed: 5 })
    g.move('draw')
    g.move('draw')
    const mine = g.state.hands[0]!
    expect(g.view(0).state).toEqual({ deck: 50, hands: [mine, g.state.hands[1]!.length, 0] })
    expect(g.view(1).state.hands[0]).toBe(1)
    expect(g.view(1).state.hands[1]).toEqual(g.state.hands[1])
  })

  it('includes the public info a client needs', () => {
    const g = createGame(hiddenHighCard, { numPlayers: 2, seed: 5 })
    g.move('draw')
    expect(g.view(1)).toMatchObject({ currentPlayer: 1, turn: 2, numPlayers: 2, result: undefined, log: g.log })
  })

  it('never mutates the real state, even if playerView mutates its copy', () => {
    const mutating = defineGame({
      ...highCard,
      playerView: (state) => {
        state.deck.length = 0
        state.hands.length = 0
        return state
      },
    })
    const g = createGame(mutating, { numPlayers: 2, seed: 5 })
    const before = g.state
    g.view(0)
    expect(g.state).toEqual(before)
  })

  it('does not alias the log or state between views', () => {
    const g = createGame(highCard, { numPlayers: 2, seed: 5 })
    g.move('draw')
    const v = g.view(0)
    v.log.length = 0
    v.state.deck.length = 0
    expect(g.view(0).log).toHaveLength(1)
    expect(g.state.deck).toHaveLength(51)
  })

  it('rejects seats that do not exist', () => {
    const g = createGame(highCard, { numPlayers: 2, seed: 5 })
    expect(() => g.view(2)).toThrow(RangeError)
    expect(() => g.view(-1)).toThrow(RangeError)
    expect(() => g.view(0.5)).toThrow(RangeError)
  })

  it('keeps the seed out of every view until the game is over, then reveals it', () => {
    const g = createGame(hiddenHighCard, { numPlayers: 2, seed: 'secret-seed' })
    expect('seed' in g.view(0)).toBe(false)
    g.move('draw')
    for (const p of [0, 1]) expect(JSON.stringify(g.view(p))).not.toContain('secret-seed')
    g.move('draw')
    expect(g.result).toBeDefined()
    expect(g.view(0).seed).toBe('secret-seed')
    expect(g.view(1).seed).toBe('secret-seed')
  })

  it('reveals numeric seeds too, including 0', () => {
    const g = createGame(highCard, { numPlayers: 2, seed: 0 })
    expect(g.view(0).seed).toBeUndefined()
    g.move('draw')
    g.move('draw')
    expect(g.view(0).seed).toBe(0)
  })

  it('lets a finished game be replayed from the revealed seed and log', () => {
    const g = createGame(hiddenHighCard, { numPlayers: 4, seed: 'replay-me' })
    for (let i = 0; i < 4; i++) g.move('draw')
    const { seed, log } = g.view(2)
    expect(seed).toBe('replay-me')
    const copy = replay(hiddenHighCard, { numPlayers: 4, seed: seed!, log })
    expect(copy.state).toEqual(g.state)
    expect(copy.result).toEqual(g.result)
  })
})

/** Build-and-pass: each turn a player may `add` any number of times, then `pass`. */
const counter = defineGame({
  name: 'Counter',
  players: { min: 2, max: 4 },
  setup: () => ({ total: 0 }),
  turn: { movesPerTurn: Infinity },
  moves: {
    add: ({ state }, n: number) => {
      if (n < 1) return invalid('Add at least 1', 'too-small')
      state.total += n
    },
    pass: ({ endTurn }) => endTurn(),
    // Calls endTurn() but then rejects the move: the turn must not end.
    addAndPass: ({ state, endTurn }, n: number) => {
      endTurn()
      if (n < 1) return invalid('Add at least 1', 'too-small')
      state.total += n
    },
  },
  endIf: ({ state }) => (state.total >= 10 ? { winners: [] } : undefined),
})

function twoMoves() {
  return defineGame({
    name: 'Two moves',
    players: { min: 2, max: 4 },
    setup: () => ({ draws: 0 }),
    turn: { movesPerTurn: 2 },
    moves: {
      draw: ({ state }) => { state.draws++ },
      finish: ({ endTurn }) => endTurn(),
    },
  })
}

describe('endTurn()', () => {
  it('ends the turn early', () => {
    const g = createGame(twoMoves(), { numPlayers: 3, seed: 1 })
    g.move('draw')
    expect(g.currentPlayer).toBe(0)
    g.move('finish')
    expect(g.currentPlayer).toBe(1)
    expect(g.turn).toBe(2)
  })

  it('supports open-ended turns with movesPerTurn: Infinity', () => {
    const g = createGame(counter, { numPlayers: 3, seed: 1 })
    for (let i = 0; i < 5; i++) g.move('add', 1)
    expect(g.currentPlayer).toBe(0)
    expect(g.turn).toBe(1)
    g.move('pass')
    expect(g.currentPlayer).toBe(1)
    expect(g.turn).toBe(2)
    g.move('pass')
    g.move('pass')
    expect(g.currentPlayer).toBe(0)
  })

  it('does nothing when the move is invalid', () => {
    const g = createGame(counter, { numPlayers: 2, seed: 1 })
    const res = g.move('addAndPass', 0)
    expect(res).toEqual({ ok: false, reason: 'Add at least 1', code: 'too-small' })
    expect(g.currentPlayer).toBe(0)
    expect(g.turn).toBe(1)
    expect(g.log).toHaveLength(0)
    expect(g.move('addAndPass', 2)).toEqual({ ok: true })
    expect(g.currentPlayer).toBe(1)
  })

  it('does not advance the turn when the move also ends the game', () => {
    const g = createGame(counter, { numPlayers: 2, seed: 1 })
    g.move('add', 9)
    g.move('addAndPass', 1)
    expect(g.result).toEqual({ winners: [] })
    expect(g.currentPlayer).toBe(0)
    expect(g.turn).toBe(1)
  })

  it('still ends the turn after movesPerTurn moves without a call', () => {
    const g = createGame(twoMoves(), { numPlayers: 2, seed: 1 })
    g.move('draw')
    g.move('draw')
    expect(g.currentPlayer).toBe(1)
  })

  it('restarts the move count for the next player after an early end', () => {
    const g = createGame(twoMoves(), { numPlayers: 2, seed: 1 })
    g.move('finish')
    g.move('draw')
    expect(g.currentPlayer).toBe(1)
    g.move('draw')
    expect(g.currentPlayer).toBe(0)
  })

  it('replays deterministically', () => {
    const g = createGame(counter, { numPlayers: 3, seed: 'x' })
    g.move('add', 2)
    g.move('pass')
    g.move('add', 3)
    g.move('add', 1)
    g.move('pass')
    const copy = replay(counter, { numPlayers: 3, seed: 'x', log: g.log })
    expect(copy.state).toEqual(g.state)
    expect(copy.currentPlayer).toBe(g.currentPlayer)
    expect(copy.turn).toBe(g.turn)
  })

  it('rejects movesPerTurn values that are neither a positive integer nor Infinity', () => {
    for (const movesPerTurn of [0, -1, 1.5, NaN, -Infinity]) {
      expect(() => createGame({ ...counter, turn: { movesPerTurn } }, { numPlayers: 2, seed: 1 })).toThrow(RangeError)
    }
  })
})

describe('custom turn order', () => {
  // Each move records who played; "skip" makes the next seat lose their turn, "reverse" flips direction.
  type S = { direction: 1 | -1; skipNext: boolean }
  const skipAndReverse: TurnOrderFn<S> = (state, { currentPlayer, numPlayers }) => {
    const hop = state.skipNext ? 2 : 1
    state.skipNext = false
    return (((currentPlayer + state.direction * hop) % numPlayers) + numPlayers) % numPlayers
  }
  const makeGame = (turn: TurnConfig, endIf?: () => { winners: number[] }) => defineGame({
    name: 'ordered',
    players: { min: 2, max: 5 },
    setup: (): S => ({ direction: 1, skipNext: false }),
    turn,
    ...(endIf ? { endIf } : {}),
    moves: {
      play: () => {},
      skip: ({ state }: { state: S }) => { state.skipNext = true },
      reverse: ({ state }: { state: S }) => { state.direction = state.direction === 1 ? -1 : 1 },
    },
  })

  const ordered = makeGame({ order: skipAndReverse })

  const seats = (names: Array<'play' | 'skip' | 'reverse'>, numPlayers = 4) => {
    const game = createGame(ordered, { numPlayers, seed: 1 })
    const seen: number[] = []
    for (const name of names) {
      seen.push(game.currentPlayer)
      expect(game.move(name)).toEqual({ ok: true })
    }
    return { game, seen }
  }

  it('passes the turn to the seat the function returns', () => {
    expect(seats(['play', 'play', 'play', 'play', 'play']).seen).toEqual([0, 1, 2, 3, 0])
  })

  it('can skip a player', () => {
    const { game, seen } = seats(['skip', 'play'])
    expect(seen).toEqual([0, 2]) // seat 1 is skipped
    expect(game.currentPlayer).toBe(3)
  })

  it('can reverse direction', () => {
    const { game, seen } = seats(['play', 'reverse', 'play'])
    expect(seen).toEqual([0, 1, 0]) // seat 1 reverses, so play goes back to seat 0
    expect(game.currentPlayer).toBe(3)
  })

  it('does not call the function when the turn stays with the same player', () => {
    const calls: number[] = []
    const game = createGame(
      makeGame({ movesPerTurn: 2, order: (_s, ctx) => { calls.push(ctx.turn); return (ctx.currentPlayer + 1) % ctx.numPlayers } }),
      { numPlayers: 2, seed: 1 },
    )
    game.move('play')
    expect(calls).toEqual([])
    game.move('play')
    expect(calls).toEqual([1])
    expect(game.currentPlayer).toBe(1)
  })

  it('does not advance the order when the move ends the game', () => {
    const calls: number[] = []
    const game = createGame(
      makeGame({ order: () => { calls.push(1); return 1 } }, () => ({ winners: [0] })),
      { numPlayers: 2, seed: 1 },
    )
    game.move('play')
    expect(calls).toEqual([])
    expect(game.currentPlayer).toBe(0)
  })

  it('persists state changes made by the order function and replays deterministically', () => {
    const { game } = seats(['skip', 'play', 'reverse', 'play', 'play'])
    const copy = replay(ordered, { numPlayers: 4, seed: 1, log: game.log })
    expect(copy.currentPlayer).toBe(game.currentPlayer)
    expect(copy.state).toEqual(game.state)
    expect(copy.turn).toBe(game.turn)
  })

  it('rejects an order function that returns an invalid seat', () => {
    for (const bad of [-1, 2, 0.5, NaN]) {
      const game = createGame(
        makeGame({ order: () => bad }),
        { numPlayers: 2, seed: 1 },
      )
      expect(() => game.move('play')).toThrow(RangeError)
      expect(game.currentPlayer).toBe(0)
      expect(game.log).toEqual([])
    }
  })
})

describe('phases', () => {
  interface S { log: string[]; bid: number; done: boolean }
  const makeGame = (over: { phases?: any; endIf?: any } = {}) => defineGame({
    name: 'phased',
    players: { min: 2, max: 3 },
    setup: (): S => ({ log: [], bid: 0, done: false }),
    moves: {
      bid({ state, player }: MoveContext<S>) { state.bid++; state.log.push(`bid${player}`) },
      play({ state, player }: MoveContext<S>) { state.log.push(`play${player}`) },
      finish({ state }: MoveContext<S>) { state.done = true },
    },
    phases: {
      auction: { moves: ['bid'], endIf: ({ state }: { state: S }) => state.bid >= 2 },
      main: { moves: ['play', 'finish'], turn: { movesPerTurn: 2 }, endIf: ({ state }: { state: S }) => state.done, next: 'scoring' },
      scoring: {},
    },
    ...over,
  } as any)
  const newGame = () => createGame(makeGame(), { numPlayers: 2, seed: 1 })

  it('starts in the first phase and is undefined without phases', () => {
    expect(newGame().phase).toBe('auction')
    const plain = createGame(defineGame({ name: 'p', players: { min: 2, max: 2 }, setup: () => ({}), moves: { a() {} } }), { numPlayers: 2, seed: 1 })
    expect(plain.phase).toBeUndefined()
  })

  it('rejects moves outside the phase with code wrong-phase and leaves no trace', () => {
    const game = newGame()
    expect(game.move('play')).toEqual({ ok: false, reason: 'Move "play" is not allowed in phase "auction"', code: 'wrong-phase' })
    expect(game.validate('play')).toMatchObject({ ok: false, code: 'wrong-phase' })
    expect(game.log).toEqual([])
    expect(game.currentPlayer).toBe(0)
    expect(game.move('nope' as never)).toMatchObject({ code: 'unknown-move' })
  })

  it('moves to the next phase when endIf passes, ending the turn', () => {
    const game = newGame()
    game.move('bid')
    expect(game.phase).toBe('auction')
    expect(game.currentPlayer).toBe(1)
    game.move('bid')
    expect(game.phase).toBe('main')
    expect(game.currentPlayer).toBe(0)
    expect(game.turn).toBe(3)
    expect(game.move('bid')).toMatchObject({ code: 'wrong-phase' })
  })

  it('applies the phase turn config over the game-level one', () => {
    const game = newGame()
    game.move('bid'); game.move('bid')
    game.move('play')
    expect(game.currentPlayer).toBe(0) // movesPerTurn: 2 in main
    game.move('play')
    expect(game.currentPlayer).toBe(1)
  })

  it('follows a named next phase and stays in the last phase', () => {
    const game = newGame()
    game.move('bid'); game.move('bid')
    game.move('finish')
    expect(game.phase).toBe('scoring')
    expect(game.validate('play').ok).toBe(true) // no moves list: all allowed
    game.move('play'); game.move('play')
    expect(game.phase).toBe('scoring')
  })

  it('supports next as a function of the state', () => {
    const def = makeGame({
      phases: {
        a: { endIf: () => true, next: (s: S) => (s.bid > 0 ? 'c' : 'b') },
        b: {},
        c: {},
      },
    })
    const game = createGame(def, { numPlayers: 2, seed: 1 })
    game.move('bid')
    expect(game.phase).toBe('c')
  })

  it('does not change phase when the game ends', () => {
    const def = makeGame({ endIf: ({ state }: { state: S }) => (state.bid >= 2 ? { winners: [0] } : undefined) })
    const game = createGame(def, { numPlayers: 2, seed: 1 })
    game.move('bid'); game.move('bid')
    expect(game.result).toEqual({ winners: [0] })
    expect(game.phase).toBe('auction')
  })

  it('exposes the phase in player views', () => {
    const game = newGame()
    expect(game.view(0).phase).toBe('auction')
    game.move('bid'); game.move('bid')
    expect(game.view(1).phase).toBe('main')
  })

  it('replays deterministically across phases', () => {
    const game = newGame()
    for (const m of ['bid', 'bid', 'play', 'play', 'finish'] as const) game.move(m)
    const copy = replay(makeGame(), { numPlayers: 2, seed: 1, log: game.log })
    expect(copy.phase).toBe(game.phase)
    expect(copy.state).toEqual(game.state)
    expect(copy.currentPlayer).toBe(game.currentPlayer)
  })

  it('validates the phase config up front', () => {
    const make = (phases: any) => () => createGame(makeGame({ phases }), { numPlayers: 2, seed: 1 })
    expect(make({})).toThrow(RangeError)
    expect(make({ a: { moves: ['ghost'] } })).toThrow(/unknown move "ghost"/)
    expect(make({ a: { next: 'zzz' } })).toThrow(/unknown next phase "zzz"/)
    expect(make({ a: { turn: { movesPerTurn: 0 } } })).toThrow(RangeError)
    expect(() => createGame(makeGame({ phases: { a: { endIf: () => true, next: () => 'zzz' } } }), { numPlayers: 2, seed: 1 }).move('bid')).toThrow(/unknown next phase/)
  })
})
