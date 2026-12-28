import { describe, expect, it } from 'vitest'
import { ACE_HIGH, cardName, createRandom, cut, deal, draw, groupCards, indexOfCard, isCard, peek, recycle, sameCard, sortCards, standardDeck, take, type Card } from '../src/index.js'

describe('standardDeck', () => {
  it('has 52 distinct cards, 13 ranks in each of the 4 suits', () => {
    const deck = standardDeck()
    expect(deck).toHaveLength(52)
    expect(new Set(deck.map((c) => `${c.suit}-${c.rank}`)).size).toBe(52)
    for (const suit of ['clubs', 'diamonds', 'hearts', 'spades']) {
      expect(deck.filter((c) => c.suit === suit).map((c) => c.rank)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13])
    }
  })

  it('returns a fresh array each call, so shuffling one deck never touches another', () => {
    const a = standardDeck()
    const b = standardDeck()
    a.reverse()
    a[0]!.rank = 2
    expect(b[0]).toEqual({ suit: 'clubs', rank: 1 })
    expect(standardDeck()[51]).toEqual({ suit: 'spades', rank: 13 })
  })

  it('combines several decks with { decks }, each card present exactly that many times', () => {
    const deck = standardDeck({ decks: 3 })
    expect(deck).toHaveLength(156)
    expect(deck.slice(0, 52)).toEqual(standardDeck())
    expect(deck.slice(52, 104)).toEqual(standardDeck())
    const counts = new Map<string, number>()
    for (const c of deck) counts.set(`${c.suit}-${c.rank}`, (counts.get(`${c.suit}-${c.rank}`) ?? 0) + 1)
    expect(counts.size).toBe(52)
    expect([...counts.values()].every((n) => n === 3)).toBe(true)
  })

  it('gives every card of a multi-deck its own object', () => {
    const deck = standardDeck({ decks: 2 })
    deck[0]!.rank = 2
    expect(deck[52]).toEqual({ suit: 'clubs', rank: 1 })
  })

  it('throws a RangeError unless decks is a positive integer', () => {
    for (const decks of [0, -1, 1.5, NaN, Infinity]) {
      expect(() => standardDeck({ decks })).toThrow(RangeError)
    }
  })
})

describe('deal', () => {
  it('deals blocks from the end of the deck and returns the rest', () => {
    const { hands, rest } = deal([1, 2, 3, 4, 5, 6, 7], 2, 3)
    expect(hands).toEqual([[5, 6, 7], [2, 3, 4]])
    expect(rest).toEqual([1])
  })

  it('does not modify the input deck', () => {
    const deck = standardDeck()
    const copy = deck.slice()
    deal(deck, 4, 5)
    expect(deck).toEqual(copy)
  })

  it('deals every card exactly once from a shuffled deck', () => {
    const { hands, rest } = deal(createRandom('deal').shuffle(standardDeck()), 4, 5)
    const all = [...hands.flat(), ...rest]
    expect(hands.every((h) => h.length === 5)).toBe(true)
    expect(new Set(all.map((c) => `${c.suit}-${c.rank}`)).size).toBe(52)
  })

  it('allows dealing the whole deck, zero hands or empty hands', () => {
    expect(deal([1, 2], 2, 1)).toEqual({ hands: [[2], [1]], rest: [] })
    expect(deal([1, 2], 0, 5)).toEqual({ hands: [], rest: [1, 2] })
    expect(deal([1, 2], 3, 0)).toEqual({ hands: [[], [], []], rest: [1, 2] })
  })

  it('throws instead of dealing short hands, and on bad counts', () => {
    expect(() => deal([1, 2, 3], 2, 2)).toThrow(RangeError)
    expect(() => deal([1, 2, 3], 1.5, 1)).toThrow(RangeError)
    expect(() => deal([1, 2, 3], 1, -1)).toThrow(RangeError)
  })
})

describe('draw', () => {
  it('draws from the end of the deck, topmost card first', () => {
    const { drawn, rest } = draw([1, 2, 3, 4, 5], 2)
    expect(drawn).toEqual([5, 4])
    expect(rest).toEqual([1, 2, 3])
  })

  it('does not modify the input deck', () => {
    const deck = standardDeck()
    const copy = deck.slice()
    draw(deck, 3)
    expect(deck).toEqual(copy)
  })

  it('draws nothing for a count of 0 and can empty the deck', () => {
    expect(draw([1, 2], 0)).toEqual({ drawn: [], rest: [1, 2] })
    expect(draw([1, 2], 2)).toEqual({ drawn: [2, 1], rest: [] })
  })

  it('matches repeated pop()', () => {
    const deck = createRandom('draw').shuffle(standardDeck())
    const popped = deck.slice()
    const expected = [popped.pop()!, popped.pop()!, popped.pop()!]
    expect(draw(deck, 3)).toEqual({ drawn: expected, rest: popped })
  })

  it('throws for too few cards or a bad count', () => {
    expect(() => draw([1, 2], 3)).toThrow(RangeError)
    expect(() => draw([1, 2], -1)).toThrow(RangeError)
    expect(() => draw([1, 2], 1.5)).toThrow(RangeError)
  })
})

describe('sortCards', () => {
  const c = (suit: Card['suit'], rank: Card['rank']): Card => ({ suit, rank })

  it('sorts by suit, then rank, with ace low by default', () => {
    const out = sortCards([c('spades', 2), c('clubs', 13), c('clubs', 1), c('hearts', 5)])
    expect(out).toEqual([c('clubs', 1), c('clubs', 13), c('hearts', 5), c('spades', 2)])
  })

  it('can sort by rank first, with the ace high and a custom suit order', () => {
    const out = sortCards([c('clubs', 1), c('spades', 13), c('hearts', 13), c('clubs', 2)], {
      by: 'rank',
      rankOrder: ACE_HIGH,
      suitOrder: ['spades', 'hearts', 'diamonds', 'clubs'],
    })
    expect(out).toEqual([c('clubs', 2), c('spades', 13), c('hearts', 13), c('clubs', 1)])
  })

  it('does not modify the input, and keeps all 52 cards of a shuffled deck', () => {
    const shuffled = createRandom('sort').shuffle(standardDeck())
    const copy = shuffled.slice()
    expect(sortCards(shuffled)).toEqual(standardDeck())
    expect(shuffled).toEqual(copy)
  })

  it('throws when a custom order is missing a suit or rank', () => {
    expect(() => sortCards([c('clubs', 1)], { suitOrder: ['hearts'] })).toThrow(RangeError)
    expect(() => sortCards([c('clubs', 1)], { rankOrder: [2, 3] })).toThrow(RangeError)
  })
})

describe('recycle', () => {
  it('keeps the top card and shuffles the rest into the stock', () => {
    const discard = [1, 2, 3, 4, 5]
    const result = recycle(discard, createRandom('recycle'))
    expect(result.discard).toEqual([5])
    expect([...result.stock].sort()).toEqual([1, 2, 3, 4])
  })

  it('is deterministic for a seed and matches random.shuffle', () => {
    const discard = standardDeck()
    const a = recycle(discard, createRandom('s'))
    const b = recycle(discard, createRandom('s'))
    expect(a).toEqual(b)
    expect(a.stock).toEqual(createRandom('s').shuffle(discard.slice(0, 51)))
  })

  it('does not modify the input', () => {
    const discard = [1, 2, 3]
    recycle(discard, createRandom('x'))
    expect(discard).toEqual([1, 2, 3])
  })

  it('supports keeping more than one card', () => {
    const result = recycle([1, 2, 3, 4, 5], createRandom('k'), 2)
    expect(result.discard).toEqual([4, 5])
    expect([...result.stock].sort()).toEqual([1, 2, 3])
  })

  it('returns an empty stock when there is nothing under the kept cards', () => {
    expect(recycle([1], createRandom('e'))).toEqual({ stock: [], discard: [1] })
    expect(recycle([], createRandom('e'))).toEqual({ stock: [], discard: [] })
    expect(recycle([1, 2], createRandom('e'), 5)).toEqual({ stock: [], discard: [1, 2] })
  })

  it('throws for a bad keep', () => {
    expect(() => recycle([1, 2], createRandom('b'), -1)).toThrow(RangeError)
    expect(() => recycle([1, 2], createRandom('b'), 1.5)).toThrow(RangeError)
  })
})

describe('cardName', () => {
  it('spells out aces and face cards and uses digits for the rest', () => {
    expect(cardName({ suit: 'hearts', rank: 12 })).toBe('Queen of hearts')
    expect(cardName({ suit: 'spades', rank: 1 })).toBe('Ace of spades')
    expect(cardName({ suit: 'clubs', rank: 11 })).toBe('Jack of clubs')
    expect(cardName({ suit: 'diamonds', rank: 13 })).toBe('King of diamonds')
    expect(cardName({ suit: 'clubs', rank: 7 })).toBe('7 of clubs')
    expect(cardName({ suit: 'clubs', rank: 10 })).toBe('10 of clubs')
  })

  it('names every card of a standard deck uniquely', () => {
    expect(new Set(standardDeck().map(cardName)).size).toBe(52)
  })

  it('rejects a rank outside 1-13', () => {
    expect(() => cardName({ suit: 'clubs', rank: 14 as never })).toThrow(RangeError)
    expect(() => cardName({ suit: 'clubs', rank: 0 as never })).toThrow(RangeError)
  })
})

describe('take', () => {
  it('removes the item at an index and keeps the rest in order', () => {
    expect(take(['a', 'b', 'c', 'd'], 1)).toEqual({ taken: 'b', rest: ['a', 'c', 'd'] })
    expect(take(['a', 'b', 'c'], 0)).toEqual({ taken: 'a', rest: ['b', 'c'] })
    expect(take(['a', 'b', 'c'], 2)).toEqual({ taken: 'c', rest: ['a', 'b'] })
  })

  it('does not modify its input', () => {
    const hand = [1, 2, 3]
    take(hand, 1)
    expect(hand).toEqual([1, 2, 3])
  })

  it('throws a RangeError for an index outside the hand or a non-integer', () => {
    for (const index of [-1, 3, 1.5, Number.NaN]) expect(() => take([1, 2, 3], index)).toThrow(RangeError)
    expect(() => take([], 0)).toThrow(RangeError)
  })
})

describe('cut', () => {
  it('moves the top cards (the end of the array) under the rest', () => {
    expect(cut([1, 2, 3, 4, 5], 2)).toEqual([4, 5, 1, 2, 3])
    expect(cut([1, 2, 3, 4, 5], 4)).toEqual([2, 3, 4, 5, 1])
  })

  it('leaves the deck as it was when cutting nothing or everything', () => {
    expect(cut([1, 2, 3], 0)).toEqual([1, 2, 3])
    expect(cut([1, 2, 3], 3)).toEqual([1, 2, 3])
    expect(cut([], 0)).toEqual([])
  })

  it('does not modify its input and keeps every card', () => {
    const deck = standardDeck()
    const cutDeck = cut(deck, 17)
    expect(deck).toEqual(standardDeck())
    expect(cutDeck).toHaveLength(52)
    expect(cutDeck.at(-1)).toEqual(deck[deck.length - 18])
  })

  it('throws a RangeError for an index outside the deck or a non-integer', () => {
    for (const index of [-1, 4, 1.5, Number.NaN]) expect(() => cut([1, 2, 3], index)).toThrow(RangeError)
  })
})

describe('sameCard', () => {
  it('is true for two cards with the same suit and rank, even as different objects', () => {
    expect(sameCard({ suit: 'hearts', rank: 12 }, { suit: 'hearts', rank: 12 })).toBe(true)
  })

  it('is false when the suit or the rank differs', () => {
    expect(sameCard({ suit: 'hearts', rank: 12 }, { suit: 'spades', rank: 12 })).toBe(false)
    expect(sameCard({ suit: 'hearts', rank: 12 }, { suit: 'hearts', rank: 11 })).toBe(false)
  })

  it('finds a card in a dealt hand by value', () => {
    const { hands } = deal(createRandom('same').shuffle(standardDeck()), 1, 7)
    const copy = { ...hands[0]![3]! }
    expect(hands[0]!.findIndex((c) => sameCard(c, copy))).toBe(3)
  })
})

describe('peek', () => {
  it('returns the top (last) item without removing it', () => {
    const pile = [{ suit: 'clubs', rank: 2 }, { suit: 'hearts', rank: 12 }] satisfies Card[]
    expect(peek(pile)).toEqual({ suit: 'hearts', rank: 12 })
    expect(pile).toHaveLength(2)
  })

  it('returns undefined for an empty pile', () => {
    expect(peek([])).toBeUndefined()
  })

  it('agrees with the end that draw() takes from', () => {
    const deck = createRandom(7).shuffle(standardDeck())
    expect(peek(deck)).toEqual(draw(deck, 1).drawn[0])
  })
})

describe('groupCards', () => {
  const hand = [
    { suit: 'hearts', rank: 7 },
    { suit: 'clubs', rank: 7 },
    { suit: 'hearts', rank: 2 },
    { suit: 'spades', rank: 7 },
  ] satisfies Card[]

  it('groups by rank, keeping first-seen key order and card order', () => {
    const groups = groupCards(hand, 'rank')
    expect([...groups.keys()]).toEqual([7, 2])
    expect(groups.get(7)).toEqual([hand[0], hand[1], hand[3]])
    expect(groups.get(2)).toEqual([hand[2]])
  })

  it('groups by suit', () => {
    const groups = groupCards(hand, 'suit')
    expect([...groups.keys()]).toEqual(['hearts', 'clubs', 'spades'])
    expect(groups.get('hearts')).toEqual([hand[0], hand[2]])
  })

  it('returns an empty map for no cards and does not modify the input', () => {
    expect(groupCards([], 'rank').size).toBe(0)
    const copy = structuredClone(hand)
    groupCards(hand, 'suit')
    expect(hand).toEqual(copy)
  })

  it('finds a set: ranks held three or more times', () => {
    const sets = [...groupCards(hand, 'rank')].filter(([, cards]) => cards.length >= 3)
    expect(sets.map(([rank]) => rank)).toEqual([7])
  })
})

describe('indexOfCard', () => {
  const hand: Card[] = [
    { suit: 'clubs', rank: 4 },
    { suit: 'hearts', rank: 12 },
    { suit: 'hearts', rank: 12 },
  ]

  it('finds a card by value, not identity, and returns the first match', () => {
    expect(indexOfCard(hand, { suit: 'hearts', rank: 12 })).toBe(1)
  })

  it('returns -1 when the card is absent or the hand is empty', () => {
    expect(indexOfCard(hand, { suit: 'spades', rank: 12 })).toBe(-1)
    expect(indexOfCard([], { suit: 'hearts', rank: 12 })).toBe(-1)
  })

  it('pairs with take() and does not modify the hand', () => {
    const { taken, rest } = take(hand, indexOfCard(hand, { suit: 'clubs', rank: 4 }))
    expect(taken).toEqual({ suit: 'clubs', rank: 4 })
    expect(rest).toHaveLength(2)
    expect(hand).toHaveLength(3)
  })
})

describe('isCard', () => {
  it('accepts every card of a standard deck', () => {
    expect(standardDeck().every(isCard)).toBe(true)
  })

  it('ignores extra properties', () => {
    expect(isCard({ suit: 'spades', rank: 1, id: 'x' })).toBe(true)
  })

  it('rejects unknown suits and out-of-range or non-integer ranks', () => {
    expect(isCard({ suit: 'stars', rank: 5 })).toBe(false)
    expect(isCard({ suit: 'hearts', rank: 0 })).toBe(false)
    expect(isCard({ suit: 'hearts', rank: 14 })).toBe(false)
    expect(isCard({ suit: 'hearts', rank: 2.5 })).toBe(false)
    expect(isCard({ suit: 'hearts', rank: '5' })).toBe(false)
    expect(isCard({ suit: 'hearts', rank: NaN })).toBe(false)
  })

  it('rejects missing fields and non-objects', () => {
    expect(isCard({ suit: 'hearts' })).toBe(false)
    expect(isCard({ rank: 5 })).toBe(false)
    expect(isCard(null)).toBe(false)
    expect(isCard(undefined)).toBe(false)
    expect(isCard('7 of clubs')).toBe(false)
    expect(isCard(7)).toBe(false)
  })
})
