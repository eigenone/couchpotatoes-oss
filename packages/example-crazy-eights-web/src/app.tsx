import { createGame, peek, sortCards, type Suit } from '@couchpotatoes/engine'
import { chooseCrazyEightsMove, crazyEights, type CrazyEightsView } from '@couchpotatoes/example-crazy-eights'
import { Card, Deck, Hand, LiveRegion, Pile, cardLabel, useAnnouncer } from '@couchpotatoes/react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'

const SUITS: Suit[] = ['clubs', 'diamonds', 'hearts', 'spades']
const HUMAN = 0
const BOT_DELAY_MS = 700

const newSeed = () => `demo-${Date.now()}`

/** Plain-language outcome for the status line and the live region; undefined while the game is still running. */
export function describeResult(winners: readonly number[] | undefined, numPlayers = 2): string | undefined {
  if (!winners) return undefined
  if (winners.length > 1) return 'The game is a draw.'
  return winners.includes(HUMAN) ? 'You win!' : (numPlayers === 2 ? 'The opponent wins.' : `${seatName(winners[0]!, numPlayers)} wins.`)
}

/** How a seat is spoken and shown: the lone opponent in a two-player game, otherwise "Bot 1", "Bot 2"… by seat. */
export function seatName(seat: number, numPlayers: number): string {
  if (seat === HUMAN) return 'You'
  return numPlayers === 2 ? 'Opponent' : `Bot ${seat}`
}

/** What a draw sounds like; drawing from an empty stock first shuffles the discard pile into a new one. */
export function describeDraw(who: string, stockBefore: number): string {
  const drew = `${who} drew a card`
  return stockBefore === 0 ? `${drew}. The discard pile was shuffled into a new draw pile.` : drew
}

/** The opponent's cards, face down; `active` marks whose turn it is (shown as a highlight, the status line and live region already say it in words). Not focusable or draggable; the group's name carries the count for screen readers. */
export function OpponentHand({ count, name = 'Opponent', active = false }: { count: number; name?: string; active?: boolean }) {
  return (
    <div className="opponent" data-active={active || undefined} role="group" aria-label={`${name}'s hand, ${count} ${count === 1 ? 'card' : 'cards'}`}>
      {Array.from({ length: count }, (_, i) => (
        <span key={i} aria-hidden="true" className="opponent__card">
          <Card style={{ '--cp-card-width': '2.5rem' } as CSSProperties} />
        </span>
      ))}
    </div>
  )
}

export function App() {
  const [round, setRound] = useState(newSeed)
  const [players, setPlayers] = useState(2)
  return (
    <>
      <nav className="site" aria-label="CouchPotatoes">
        <a href="/">← CouchPotatoes</a>
        <a href="https://github.com/eigenone/couchpotatoes-oss/tree/main/packages/example-crazy-eights-web">How this table is built</a>
      </nav>
      <Table
        key={`${players}:${round}`}
        seed={round}
        numPlayers={players}
        onRestart={() => setRound(newSeed())}
        onPlayers={(n) => {
          setPlayers(n)
          setRound(newSeed())
        }}
      />
    </>
  )
}

/** You (seat 0) against 1-3 bots that play sensibly. Every move goes through the engine, so illegal plays are rejected with a reason. */
function Table({ seed, numPlayers, onRestart, onPlayers }: { seed: string; numPlayers: number; onRestart: () => void; onPlayers: (n: number) => void }) {
  const game = useRef(createGame(crazyEights, { numPlayers, seed })).current
  const [moves, rerender] = useState(0)
  const [calling, setCalling] = useState<number | undefined>()
  const [dragging, setDragging] = useState<number | null>(null)
  const [sorted, setSorted] = useState(false)
  const { announce, message } = useAnnouncer({ interval: 0 })

  const seat = game.currentPlayer
  const view = game.view(HUMAN).state as CrazyEightsView
  const hand = view.hands[HUMAN]!
  // Display order: indexes into `hand`. Sorting only changes what you see; moves still use engine indexes.
  const order = sorted ? sortCards(hand).map((card) => hand.indexOf(card)) : hand.map((_, i) => i)
  const top = peek(view.discard)!
  const winners = game.result?.winners
  const outcome = describeResult(winners, numPlayers)
  const name = (s: number) => seatName(s, numPlayers)
  const bots = Array.from({ length: numPlayers - 1 }, (_, i) => i + 1)
  const myTurn = !winners && seat === HUMAN

  // A bot moves after a short pause so you can see what it did. `moves` re-arms this when a bot draws a playable card and keeps its turn.
  useEffect(() => {
    if (winners || seat === HUMAN) return
    const timer = setTimeout(() => {
      const call = chooseCrazyEightsMove(game.view(seat).state as CrazyEightsView, seat, game.legalMoves())
      const before = game.state.hands[seat]!.slice()
      const stockBefore = game.state.stock.length
      const result = game.move(call.move as 'play', ...(call.args as [number, Suit?]))
      if (result.ok) {
        const [index] = call.args as [number?]
        if (call.move === 'draw') announce(describeDraw(name(seat), stockBefore))
        else announce(call.move === 'play' ? `${name(seat)} played the ${cardLabel(before[index!]!)}` : `${name(seat)} passed`)
      }
      rerender((n) => n + 1)
    }, BOT_DELAY_MS)
    return () => clearTimeout(timer)
  }, [seat, moves, winners, game, announce, rerender, numPlayers])

  // Sighted players see the status line change; screen reader users hear it.
  useEffect(() => {
    if (outcome) announce(`Game over. ${outcome}`)
  }, [outcome, announce])

  function human(ok: boolean, text: string, error?: string) {
    announce(ok ? text : (error ?? 'That move is not allowed'))
    rerender((n) => n + 1)
  }

  function play(index: number, suit?: Suit) {
    const card = hand[index]!
    const result = game.move('play', index, suit)
    setCalling(undefined)
    human(result.ok, `You played the ${cardLabel(card)}`, result.ok ? undefined : result.reason)
  }

  /** Keyboard play and drag-to-play share this path, so an 8 always asks for a suit. */
  function choose(index: number) {
    if (!myTurn) return
    if (hand[index]!.rank === 8) setCalling(index)
    else play(index)
  }

  /** Whether the card at `index` could be played now; an 8 is checked with any suit called. */
  function legal(index: number) {
    const card = hand[index]
    return card !== undefined && game.validate('play', index, card.rank === 8 ? SUITS[0] : undefined).ok
  }

  function simple(name: 'draw' | 'pass', text: string) {
    const result = game.move(name)
    human(result.ok, text, result.ok ? undefined : result.reason)
  }

  return (
    <main className="table" aria-label="Crazy Eights">
      <h1>Crazy Eights</h1>
      <LiveRegion message={message} />
      <p>
        {outcome ?? (myTurn ? 'Your turn.' : `${name(seat)} is thinking…`)} Suit in play:{' '}
        <strong>{view.activeSuit}</strong>.{' '}
        {bots.map((s) => `${name(s)} holds ${view.handSizes[s]} ${view.handSizes[s] === 1 ? 'card' : 'cards'}.`).join(' ')}
      </p>
      {bots.map((s) => (
        <OpponentHand key={s} count={view.handSizes[s]!} name={name(s)} active={!winners && seat === s} />
      ))}
      <div className="felt">
        <Deck count={view.stockCount} onDraw={() => myTurn && simple('draw', describeDraw('You', view.stockCount))} />
        <Pile top={top} count={view.discard.length} dropTarget="pile" droppable={myTurn && dragging !== null && legal(dragging)} />
      </div>
      <div className="actions">
        <button type="button" disabled={!myTurn} onClick={() => simple('pass', 'You passed')}>Pass</button>
        <button type="button" aria-pressed={sorted} onClick={() => setSorted((s) => !s)}>Sort hand</button>
        <span role="group" aria-label="Players" className="actions">
          {[2, 3, 4].map((n) => (
            <button key={n} type="button" aria-pressed={n === numPlayers} onClick={() => n !== numPlayers && onPlayers(n)}>
              {n} players
            </button>
          ))}
        </span>
        <button type="button" onClick={onRestart}>New game</button>
      </div>
      <Hand
        label="Your hand"
        cards={order.map((i) => hand[i]!)}
        onPlay={([index]) => choose(order[index!]!)}
        onDrop={({ indexes }) => choose(order[indexes[0]!]!)}
        onDragChange={(index) => setDragging(index === null ? null : order[index]!)}
      />
      {calling !== undefined && myTurn && (
        <div className="actions" role="group" aria-label="Call a suit">
          {SUITS.map((suit, i) => (
            <button key={suit} type="button" autoFocus={i === 0} onClick={() => play(calling, suit)}>
              Call {suit}
            </button>
          ))}
        </div>
      )}
    </main>
  )
}
