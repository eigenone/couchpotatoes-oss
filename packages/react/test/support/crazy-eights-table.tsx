import { createGame, type Suit } from '@couchpotatoes/engine'
import { crazyEights, type CrazyEightsView } from '@couchpotatoes/example-crazy-eights'
import { useState } from 'react'
import { Deck, Hand, LiveRegion, Pile, useAnnouncer, cardLabel } from '../../src/index.js'

const SUITS: Suit[] = ['clubs', 'diamonds', 'hearts', 'spades']

export type CrazyEightsGame = ReturnType<typeof newGame>
export const newGame = (seed: string, numPlayers = 2) => createGame(crazyEights, { numPlayers, seed })

/** A hot-seat Crazy Eights table: shows the current player's view and handles every move with the keyboard-reachable components. */
export function CrazyEightsTable({ game }: { game: CrazyEightsGame }) {
  const [, rerender] = useState(0)
  const [calling, setCalling] = useState<number | undefined>()
  const { announce, message } = useAnnouncer({ interval: 0 })

  const seat = game.currentPlayer
  const view = game.view(seat).state as CrazyEightsView
  const hand = view.hands[seat]!
  const top = view.discard[view.discard.length - 1]!
  const winners = game.result?.winners

  function done(ok: boolean, text: string, error?: string) {
    announce(ok ? text : (error ?? 'That move is not allowed'))
    rerender((n) => n + 1)
  }

  function play(index: number, suit?: Suit) {
    const card = hand[index]!
    const result = game.move('play', index, suit)
    setCalling(undefined)
    done(result.ok, `Player ${seat + 1} played the ${cardLabel(card)}`, result.ok ? undefined : result.reason)
  }

  function draw() {
    const result = game.move('draw')
    done(result.ok, `Player ${seat + 1} drew a card`, result.ok ? undefined : result.reason)
  }

  function pass() {
    const result = game.move('pass')
    done(result.ok, `Player ${seat + 1} passed`, result.ok ? undefined : result.reason)
  }

  if (winners) return <p role="status">Winner: {winners.map((w) => `Player ${w + 1}`).join(', ')}</p>

  return (
    <main aria-label="Crazy Eights">
      <LiveRegion message={message} />
      <p>Player {seat + 1} to move. Suit in play: {view.activeSuit}</p>
      <Deck count={view.stockCount} onDraw={draw} />
      <Pile top={top} count={view.discard.length} />
      <button type="button" onClick={pass}>Pass</button>
      <Hand
        label="Your hand"
        cards={hand}
        width={500}
        onPlay={([index]) => (hand[index!]!.rank === 8 ? setCalling(index) : play(index!))}
      />
      {calling !== undefined && (
        <div role="group" aria-label="Call a suit">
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
