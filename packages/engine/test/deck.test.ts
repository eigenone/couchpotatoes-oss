import { describe, expect, it } from 'vitest'
import { createRandom, deal, standardDeck } from '../src/index.js'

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
