import { describe, expect, it } from 'vitest'
import { standardDeck } from '../src/index.js'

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
