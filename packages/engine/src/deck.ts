import type { Random } from './random.js'

export type Suit = 'clubs' | 'diamonds' | 'hearts' | 'spades'
/** 1 = Ace, 11 = Jack, 12 = Queen, 13 = King. */
export type Rank = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13

export interface Card {
  suit: Suit
  rank: Rank
}

const ACE_LOW: readonly Rank[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]
const SUITS: readonly Suit[] = ['clubs', 'diamonds', 'hearts', 'spades']

export interface StandardDeckOptions {
  /** How many 52-card decks to combine, for games played with a shoe or double deck. Default 1. */
  decks?: number
}

/**
 * A fresh, ordered 52-card deck. Shuffle it with `random.shuffle()`. Pass `{ decks: 2 }` for two
 * decks (the full ordered deck repeated). Throws a `RangeError` unless `decks` is a positive integer.
 */
export function standardDeck(options: StandardDeckOptions = {}): Card[] {
  const { decks = 1 } = options
  if (!Number.isInteger(decks) || decks < 1) throw new RangeError(`standardDeck: decks must be a positive integer, got ${decks}`)
  const one = SUITS.flatMap((suit) => ACE_LOW.map((rank) => ({ suit, rank })))
  return Array.from({ length: decks }, () => one.map((card) => ({ ...card }))).flat()
}

/**
 * Type guard for a well-formed card: an object with a known suit and an integer rank from 1 to 13.
 * Use it in a move to check a card argument that came from a UI or the network before trusting it.
 * Extra properties are ignored, and anything that is not a card (including `null`) returns false.
 */
export function isCard(value: unknown): value is Card {
  if (typeof value !== 'object' || value === null) return false
  const { suit, rank } = value as Record<string, unknown>
  return SUITS.includes(suit as Suit) && Number.isInteger(rank) && (rank as number) >= 1 && (rank as number) <= 13
}

/** True when two cards have the same suit and rank, however they were created. */
export function sameCard(a: Card, b: Card): boolean {
  return a.suit === b.suit && a.rank === b.rank
}

/**
 * Index of the first card in `cards` with the same suit and rank as `card`, or -1 when there is
 * none. Handy for turning a card a player picked into the `index` that `take()` expects.
 */
export function indexOfCard(cards: readonly Card[], card: Card): number {
  return cards.findIndex((c) => sameCard(c, card))
}

const RANK_NAMES: Readonly<Partial<Record<Rank, string>>> = { 1: 'Ace', 11: 'Jack', 12: 'Queen', 13: 'King' }

/**
 * Plain-English name of a card for logs, messages and screen readers, e.g. "Queen of hearts" or
 * "7 of clubs". Throws a `RangeError` for a rank outside 1-13.
 */
export function cardName(card: Card): string {
  if (!Number.isInteger(card.rank) || card.rank < 1 || card.rank > 13) throw new RangeError(`cardName() rank must be 1-13, got ${card.rank}`)
  return `${RANK_NAMES[card.rank] ?? card.rank} of ${card.suit}`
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

/**
 * Look at the top of a pile (the END of the array) without removing it. Returns `undefined` for an
 * empty pile. The input is not modified.
 */
export function peek<T>(pile: readonly T[]): T | undefined {
  return pile[pile.length - 1]
}

/**
 * Take the item at `index` out of `items` (a hand, say) and return it with the items that remain,
 * in their original order. The input is not modified. Throws a `RangeError` when `index` is not an
 * integer inside the array.
 */
export function take<T>(items: readonly T[], index: number): { taken: T; rest: T[] } {
  if (!Number.isInteger(index) || index < 0 || index >= items.length) {
    throw new RangeError(`take() index must be an integer from 0 to ${items.length - 1}, got ${index}`)
  }
  return { taken: items[index]!, rest: [...items.slice(0, index), ...items.slice(index + 1)] }
}

/**
 * Cut a deck: lift the top `index` cards (the END of the array) and put them under the rest, so
 * the card that was `index` cards down becomes the new top. The input is not modified. Cutting
 * 0 cards or the whole deck changes nothing. Throws a `RangeError` when `index` is not an integer
 * from 0 to `deck.length`.
 */
export function cut<T>(deck: readonly T[], index: number): T[] {
  if (!Number.isInteger(index) || index < 0 || index > deck.length) {
    throw new RangeError(`cut() index must be an integer from 0 to ${deck.length}, got ${index}`)
  }
  const split = deck.length - index
  return [...deck.slice(split), ...deck.slice(0, split)]
}

/**
 * Recycle a discard pile into a new stock when the draw pile runs out. The top `keep` cards of
 * `discard` (the END of the array, default 1) stay as the new discard pile; everything under them
 * is shuffled with `random` into the new stock. Inputs are not modified. Throws a `RangeError` for
 * a bad `keep`. With `keep` or fewer cards there is nothing to recycle and `stock` is empty.
 */
export function recycle<T>(discard: readonly T[], random: Random, keep = 1): { stock: T[]; discard: T[] } {
  if (!Number.isInteger(keep) || keep < 0) throw new RangeError(`recycle() keep must be a non-negative integer, got ${keep}`)
  const split = Math.max(0, discard.length - keep)
  return { stock: random.shuffle(discard.slice(0, split)), discard: discard.slice(split) }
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

/**
 * Group cards by `'rank'` or `'suit'`, for spotting pairs, sets and flushes. Returns a `Map` whose
 * keys are in first-seen order and whose cards keep their order from `cards`. The input is not
 * modified and the card objects are not copied.
 */
export function groupCards(cards: readonly Card[], by: 'rank'): Map<Rank, Card[]>
export function groupCards(cards: readonly Card[], by: 'suit'): Map<Suit, Card[]>
export function groupCards(cards: readonly Card[], by: 'rank' | 'suit'): Map<Rank | Suit, Card[]> {
  const groups = new Map<Rank | Suit, Card[]>()
  for (const card of cards) {
    const key = card[by]
    const group = groups.get(key)
    if (group) group.push(card)
    else groups.set(key, [card])
  }
  return groups
}
