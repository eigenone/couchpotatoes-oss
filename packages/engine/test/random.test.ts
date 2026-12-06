import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { createRandom } from '../src/index.js'

describe('createRandom', () => {
  it('is deterministic for the same numeric or string seed', () => {
    const seq = (seed: number | string) => {
      const r = createRandom(seed)
      return Array.from({ length: 20 }, () => r.nextUint32())
    }
    expect(seq(42)).toEqual(seq(42))
    expect(seq('game-night')).toEqual(seq('game-night'))
    expect(seq(42)).not.toEqual(seq(43))
  })

  it('can be saved and restored mid-sequence', () => {
    const a = createRandom(7)
    a.next(); a.next()
    const b = createRandom(7, a.getState())
    expect(Array.from({ length: 5 }, () => b.next())).toEqual(Array.from({ length: 5 }, () => a.next()))
  })

  it('next() stays in [0, 1)', () => {
    const r = createRandom(1)
    for (let i = 0; i < 10_000; i++) {
      const x = r.next()
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x).toBeLessThan(1)
    }
  })

  it('int() covers the inclusive range and nothing outside it', () => {
    const r = createRandom(99)
    const seen = new Set<number>()
    for (let i = 0; i < 5_000; i++) {
      const x = r.int(-2, 3)
      expect(x).toBeGreaterThanOrEqual(-2)
      expect(x).toBeLessThanOrEqual(3)
      seen.add(x)
    }
    expect([...seen].sort((a, b) => a - b)).toEqual([-2, -1, 0, 1, 2, 3])
  })

  it('d6() is roughly uniform', () => {
    const r = createRandom('dice')
    const counts = [0, 0, 0, 0, 0, 0]
    const n = 60_000
    for (let i = 0; i < n; i++) counts[r.d6() - 1]!++
    for (const c of counts) expect(Math.abs(c - n / 6)).toBeLessThan(n / 6 * 0.05)
  })

  it('roll() returns the requested number of dice', () => {
    const dice = createRandom(3).roll(4, 8)
    expect(dice).toHaveLength(4)
    for (const d of dice) {
      expect(d).toBeGreaterThanOrEqual(1)
      expect(d).toBeLessThanOrEqual(8)
    }
  })

  it('shuffle() returns a permutation and leaves the input alone', () => {
    const input = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    const out = createRandom(5).shuffle(input)
    expect(out).not.toBe(input)
    expect([...out].sort((a, b) => a - b)).toEqual([...input])
    expect(out).not.toEqual([...input])
  })

  it('pick() picks from the array', () => {
    expect(['a', 'b', 'c']).toContain(createRandom(1).pick(['a', 'b', 'c']))
  })

  it('rejects bad arguments', () => {
    const r = createRandom(1)
    expect(() => r.int(5, 1)).toThrow(RangeError)
    expect(() => r.int(1.5, 3)).toThrow(RangeError)
    expect(() => r.roll(-1, 6)).toThrow(RangeError)
    expect(() => r.roll(1, 0)).toThrow(RangeError)
    expect(() => r.pick([])).toThrow(RangeError)
  })

  it('produces pinned sequences, so saved seeds replay the same across releases', () => {
    // Changing the algorithm breaks every stored replay. If one of these fails,
    // that is a breaking change and needs a major version bump.
    const nums = createRandom(42)
    expect(Array.from({ length: 5 }, () => nums.nextUint32())).toEqual([2581720956, 1925393290, 3661312704, 2876485805, 750819978])
    const strs = createRandom('couchpotatoes')
    expect(Array.from({ length: 5 }, () => strs.nextUint32())).toEqual([2239380034, 4283443426, 1681260359, 485919283, 3867758000])
    expect(createRandom('seed').roll(6, 6)).toEqual([3, 5, 4, 1, 3, 1])
    expect(createRandom('seed').shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])).toEqual([4, 7, 8, 1, 5, 10, 9, 6, 2, 3])
  })

  it('shuffle() is unbiased: every permutation of 4 items is about equally likely', () => {
    const r = createRandom('fisher-yates')
    const counts = new Map<string, number>()
    const n = 48_000
    for (let i = 0; i < n; i++) {
      const key = r.shuffle([1, 2, 3, 4]).join('')
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    expect(counts.size).toBe(24)
    for (const c of counts.values()) expect(Math.abs(c - n / 24)).toBeLessThan((n / 24) * 0.1)
  })

  it('shuffle() handles empty and single-item arrays', () => {
    const r = createRandom(1)
    expect(r.shuffle([])).toEqual([])
    expect(r.shuffle(['only'])).toEqual(['only'])
  })

  it('int() with equal bounds returns that value and int() accepts the full 32-bit range', () => {
    const r = createRandom(8)
    expect(r.int(7, 7)).toBe(7)
    const x = r.int(0, 2 ** 32 - 1)
    expect(x).toBeGreaterThanOrEqual(0)
    expect(x).toBeLessThanOrEqual(2 ** 32 - 1)
    expect(() => r.int(0, 2 ** 32)).toThrow(RangeError)
  })

  it('roll(0, n) is an empty roll', () => {
    expect(createRandom(2).roll(0, 6)).toEqual([])
  })

  it('the engine source never calls Math.random()', () => {
    const dir = new URL('../src/', import.meta.url)
    for (const file of readdirSync(dir).filter((f) => f.endsWith('.ts'))) {
      // Strip comments so the doc comment mentioning Math.random() is fine.
      const code = readFileSync(new URL(file, dir), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
      expect(code, file).not.toMatch(/Math\.random/)
    }
  })

  it('rejects numeric seeds that would alias another seed', () => {
    for (const bad of [NaN, Infinity, -Infinity, 1.5, -1, 2 ** 32, 2 ** 53]) {
      expect(() => createRandom(bad), String(bad)).toThrow(RangeError)
    }
  })

  it('accepts the boundary seeds 0 and 2^32 - 1 as distinct generators', () => {
    const a = createRandom(0).nextUint32()
    const b = createRandom(2 ** 32 - 1).nextUint32()
    expect(a).not.toBe(b)
    expect(createRandom(2 ** 32 - 1).nextUint32()).toBe(b)
  })

  it('rejects a restore state that is not an integer from 0 to 2^32 - 1', () => {
    for (const bad of [NaN, Infinity, -Infinity, 1.5, -1, 2 ** 32, 2 ** 53]) {
      expect(() => createRandom(1, bad), String(bad)).toThrow(RangeError)
    }
    expect(() => createRandom(1, NaN)).toThrow(/state/)
  })

  it('restores from getState(), including the boundary states 0 and 2^32 - 1', () => {
    const original = createRandom('save-me')
    original.roll(5, 6)
    const resumed = createRandom('save-me', original.getState())
    expect(Array.from({ length: 10 }, () => resumed.nextUint32())).toEqual(
      Array.from({ length: 10 }, () => original.nextUint32()),
    )
    for (const edge of [0, 2 ** 32 - 1]) {
      expect(createRandom(1, edge).getState()).toBe(edge)
      expect(createRandom(1, edge).nextUint32()).toBe(createRandom(2, edge).nextUint32())
    }
  })
})
