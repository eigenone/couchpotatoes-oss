import { createGame, createRandom } from '@couchpotatoes/engine'
import { Hand, LiveRegion, Pile, cardLabel, useAnnouncer } from '@couchpotatoes/react'
import { useRef, useState } from 'react'
import { highCard, type HighCardView } from './high-card.js'

/**
 * A one-screen table for High Card: you are seat 0, the other seats are random bots that answer
 * as soon as you play. Every move goes through the engine; the table only draws `game.view(0)`.
 * Keyboard: Tab to the hand, arrows to move, Enter (or Space) to play the focused card.
 */
export function Table({ seed = 'template', numPlayers = 2 }: { seed?: string; numPlayers?: number }) {
  const game = useRef(createGame(highCard, { numPlayers, seed })).current
  const bot = useRef(createRandom(`${seed}:bot`)).current
  const [, rerender] = useState(0)
  const { announce, message } = useAnnouncer({ interval: 0 })

  const view = game.view(0).state as HighCardView
  const hand = view.hands[0]!
  const winners = game.result?.winners
  const over = winners !== undefined
  const status = over
    ? winners.length > 1 ? 'The game is a draw.' : winners.includes(0) ? 'You win!' : `Seat ${winners[0]} wins.`
    : 'Your turn: play a card.'

  function play(index: number) {
    const card = hand[index]!
    const before = view.wins.slice()
    const result = game.move('play', index)
    if (!result.ok) return announce(result.reason)
    const said = [`You played the ${cardLabel(card)}`]
    // The bots answer straight away; the round is scored once the last seat has played.
    while (!game.result && game.currentPlayer !== 0) {
      const call = bot.pick(game.legalMoves())
      const seat = game.currentPlayer
      const played = game.state.hands[seat]![call.args[0] as number]!
      game.move('play', ...(call.args as [number]))
      said.push(`Seat ${seat} played the ${cardLabel(played)}`)
    }
    const now = game.view(0).state as HighCardView
    const taker = now.wins.findIndex((n, seat) => n > before[seat]!)
    said.push(taker === -1 ? 'Nobody takes the round' : taker === 0 ? 'You take the round' : `Seat ${taker} takes the round`)
    if (game.result) said.push('Game over')
    announce(said.join('. '))
    rerender((n) => n + 1)
  }

  return (
    <main aria-label="High Card">
      <h1>High Card</h1>
      <LiveRegion message={message} />
      <p>{status} Rounds won: {view.wins.map((n, seat) => `${seat === 0 ? 'you' : `seat ${seat}`} ${n}`).join(', ')}.</p>
      <Pile label="Cards on the table" top={view.table.at(-1)} count={view.table.length} />
      <Hand label="Your hand" cards={hand} onPlay={([index]) => !over && play(index!)} />
    </main>
  )
}
