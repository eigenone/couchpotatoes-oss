export type Suit = 'clubs' | 'diamonds' | 'hearts' | 'spades'
/** 1 = Ace, 11 = Jack, 12 = Queen, 13 = King. */
export type Rank = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13

export interface Card {
  suit: Suit
  rank: Rank
}

const SUITS: readonly Suit[] = ['clubs', 'diamonds', 'hearts', 'spades']

/** A fresh, ordered 52-card deck. Shuffle it with `random.shuffle()`. */
export function standardDeck(): Card[] {
  return SUITS.flatMap((suit) => Array.from({ length: 13 }, (_, i) => ({ suit, rank: (i + 1) as Rank })))
}

/**
 * Deal `handSize` cards to each of `numHands` hands from the top of `deck`, where the top is the
 * END of the array (the same end `Array.prototype.pop()` draws from). Returns the hands and the
 * cards left over. The input is not modified. Hand 0 is dealt first, taking the topmost block.
 * Throws a `RangeError` if the deck is too small, rather than dealing short hands.
 */
export function deal<T>(deck: readonly T[], numHands: number, handSize: number): { hands: T[][]; rest: T[] } {
  if (!Number.isInteger(numHands) || numHands < 0) throw new RangeError(`deal() numHands must be a non-negative integer, got ${numHands}`)
  if (!Number.isInteger(handSize) || handSize < 0) throw new RangeError(`deal() handSize must be a non-negative integer, got ${handSize}`)
  if (numHands * handSize > deck.length) {
    throw new RangeError(`deal() needs ${numHands * handSize} cards for ${numHands} hands of ${handSize}, but the deck has ${deck.length}`)
  }
  const rest = deck.slice()
  const hands = Array.from({ length: numHands }, () => rest.splice(rest.length - handSize, handSize))
  return { hands, rest }
}
