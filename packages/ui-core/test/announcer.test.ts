import { describe, expect, it } from 'vitest'
import { announce, clearAnnouncements, createAnnouncer, nextAnnouncement } from '../src/index.js'

describe('announcer', () => {
  it('starts empty and returns null when nothing is waiting', () => {
    const a = createAnnouncer()
    expect(a.queue).toEqual([])
    expect(nextAnnouncement(a)).toEqual({ message: null, state: a })
  })

  it('delivers messages in order', () => {
    let a = createAnnouncer()
    a = announce(a, 'You drew the 7 of diamonds')
    a = announce(a, 'Bob played an 8 and called hearts')
    const first = nextAnnouncement(a)
    expect(first.message).toBe('You drew the 7 of diamonds')
    const second = nextAnnouncement(first.state)
    expect(second.message).toBe('Bob played an 8 and called hearts')
    expect(nextAnnouncement(second.state).message).toBeNull()
  })

  it('does not mutate the previous state', () => {
    const a = createAnnouncer()
    announce(a, 'hello')
    expect(a.queue).toEqual([])
  })

  it('trims and ignores empty messages', () => {
    let a = createAnnouncer()
    a = announce(a, '   ')
    a = announce(a, '')
    expect(a.queue).toEqual([])
    expect(announce(a, '  Your turn  ').queue).toEqual(['Your turn'])
  })

  it('drops a message identical to the one queued just before it', () => {
    let a = createAnnouncer()
    a = announce(a, 'Your turn')
    const same = announce(a, 'Your turn ')
    expect(same).toBe(a)
    a = announce(a, 'Bob passed')
    a = announce(a, 'Your turn')
    expect(a.queue).toEqual(['Your turn', 'Bob passed', 'Your turn'])
  })

  it('keeps only the newest messages when the queue is full', () => {
    let a = createAnnouncer({ maxQueue: 2 })
    for (const m of ['one', 'two', 'three']) a = announce(a, m)
    expect(a.queue).toEqual(['two', 'three'])
  })

  it('rejects an invalid maxQueue', () => {
    expect(() => createAnnouncer({ maxQueue: 0 })).toThrow(RangeError)
    expect(() => createAnnouncer({ maxQueue: 1.5 })).toThrow(RangeError)
  })

  it('clears waiting messages', () => {
    let a = announce(createAnnouncer(), 'hello')
    a = clearAnnouncements(a)
    expect(a.queue).toEqual([])
    expect(clearAnnouncements(a)).toBe(a)
  })
})
