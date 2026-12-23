export type Suit = 'clubs' | 'diamonds' | 'hearts' | 'spades'
/** 1 = Ace, 11 = Jack, 12 = Queen, 13 = King. */
export type Rank = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13

export interface Card {
  suit: Suit
  rank: Rank
}

const ACE_LOW: readonly Rank[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]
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

/**
 * Draw `count` cards from the top of `deck`, where the top is the END of the array. `drawn` lists
 * the cards in the order `Array.prototype.pop()` would give them (topmost first). The input is not
 * modified. Throws a `RangeError` for a bad `count` or a deck with too few cards.
 */
export function draw<T>(deck: readonly T[], count: number): { drawn: T[]; rest: T[] } {
  if (!Number.isInteger(count) || count < 0) throw new RangeError(`draw() count must be a non-negative integer, got ${count}`)
  if (count > deck.length) throw new RangeError(`draw() needs ${count} cards, but the deck has ${deck.length}`)
  const rest = deck.slice(0, deck.length - count)
  return { drawn: deck.slice(deck.length - count).reverse(), rest }
}

export interface SortCardsOptions {
  /** Suit order, lowest first. Default: clubs, diamonds, hearts, spades. */
  suitOrder?: readonly Suit[]
  /** Rank order, lowest first. Default: ace low (1 to 13). Pass `ACE_HIGH` for ace-high games. */
  rankOrder?: readonly Rank[]
  /** Sort by suit first, then rank (the default), or by rank first, then suit. */
  by?: 'suit' | 'rank'
}

/** Rank order with the ace above the king, for `sortCards(cards, { rankOrder: ACE_HIGH })`. */
export const ACE_HIGH: readonly Rank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 1]

/**
 * Return a new array of cards sorted for display, e.g. a player's hand. The input is not modified
 * and the sort is stable. Suits or ranks missing from a custom order throw a `RangeError`.
 */
export function sortCards(cards: readonly Card[], options: SortCardsOptions = {}): Card[] {
  const suitOrder = options.suitOrder ?? SUITS
  const rankOrder = options.rankOrder ?? ACE_LOW
  const key = (card: Card): [number, number] => {
    const s = suitOrder.indexOf(card.suit)
    const r = rankOrder.indexOf(card.rank)
    if (s < 0) throw new RangeError(`sortCards() suitOrder is missing "${card.suit}"`)
    if (r < 0) throw new RangeError(`sortCards() rankOrder is missing rank ${card.rank}`)
    return options.by === 'rank' ? [r, s] : [s, r]
  }
  return cards
    .map((card) => ({ card, k: key(card) }))
    .sort((a, b) => a.k[0] - b.k[0] || a.k[1] - b.k[1])
    .map((x) => x.card)
}
