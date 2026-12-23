import { describe, expect, it } from 'vitest'
import { ACE_HIGH, createRandom, deal, draw, sortCards, standardDeck, type Card } from '../src/index.js'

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
