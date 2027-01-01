import type { MoveCall, Suit } from '@couchpotatoes/engine'
import type { CrazyEightsView } from './crazy-eights.js'

const WILD = 8

/** The suit held most often, ties going to the first in `order`. Falls back to `fallback` for an empty hand. */
function commonestSuit(cards: readonly { suit: Suit }[], fallback: Suit): Suit {
  const counts = new Map<Suit, number>()
  for (const { suit } of cards) counts.set(suit, (counts.get(suit) ?? 0) + 1)
  let best = fallback
  let bestCount = 0
  for (const [suit, n] of counts) if (n > bestCount) [best, bestCount] = [suit, n]
  return best
}

/**
 * Pick a move from what `seat` can see, using a few sensible habits rather than chance:
 * keep 8s for when nothing else fits, prefer the card that leaves you with the most of its suit,
 * and call the suit you hold most of after an 8. It reads only `view`, so it plays fair.
 * Pass the game's `legalMoves()` as `legal`.
 */
export function chooseCrazyEightsMove(view: CrazyEightsView, seat: number, legal: readonly MoveCall[]): MoveCall {
  const hand = view.hands[seat]!
  const plays = legal.filter((call) => call.move === 'play')
  if (plays.length === 0) return legal.find((call) => call.move === 'draw') ?? legal[0]!

  const indexOf = (call: MoveCall) => (call.args as [number])[0]
  const plain = plays.filter((call) => hand[indexOf(call)]!.rank !== WILD)
  if (plain.length > 0) {
    // Playing a card spends one of its suit, so favour the suit we hold most of, then the higher rank.
    const held = (call: MoveCall) => hand.filter((c) => c.suit === hand[indexOf(call)]!.suit).length
    return plain.reduce((best, call) => {
      const [a, b] = [held(call), held(best)]
      return a > b || (a === b && hand[indexOf(call)]!.rank > hand[indexOf(best)]!.rank) ? call : best
    })
  }

  // Only 8s fit: play one, calling the suit we hold most of among the other cards.
  const eight = plays[0]!
  const rest = hand.filter((_, i) => i !== indexOf(eight))
  const suit = commonestSuit(rest, view.activeSuit)
  return plays.find((call) => indexOf(call) === indexOf(eight) && (call.args as unknown[])[1] === suit) ?? eight
}
