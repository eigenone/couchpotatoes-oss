/**
 * Queue of polite live-region messages. The text comes from the game (so hidden information
 * stays hidden); the announcer only orders, de-duplicates and bounds it. Like the hand model it is
 * a set of pure functions over an immutable state, so any renderer can drive it.
 */
export interface AnnouncerOptions {
  /** Most messages kept waiting. The oldest are dropped first. Default 20. */
  readonly maxQueue?: number
}

export interface AnnouncerState {
  /** Messages waiting to be spoken, oldest first. */
  readonly queue: readonly string[]
  readonly maxQueue: number
}

export function createAnnouncer(options: AnnouncerOptions = {}): AnnouncerState {
  const maxQueue = options.maxQueue ?? 20
  if (!Number.isInteger(maxQueue) || maxQueue < 1) {
    throw new RangeError(`maxQueue must be a positive integer, got ${maxQueue}`)
  }
  return { queue: [], maxQueue }
}

/**
 * Queue a message. Surrounding whitespace is trimmed, empty messages are ignored, and a message
 * identical to the one queued just before it is dropped (a double-fired event is announced once).
 */
export function announce(state: AnnouncerState, message: string): AnnouncerState {
  const text = message.trim()
  if (text === '' || state.queue[state.queue.length - 1] === text) return state
  return { ...state, queue: [...state.queue, text].slice(-state.maxQueue) }
}

/** Take the next message to speak, or `message: null` when nothing is waiting. */
export function nextAnnouncement(state: AnnouncerState): { message: string | null; state: AnnouncerState } {
  if (state.queue.length === 0) return { message: null, state }
  return { message: state.queue[0] as string, state: { ...state, queue: state.queue.slice(1) } }
}

/** Drop everything waiting, for example when a new game starts. */
export function clearAnnouncements(state: AnnouncerState): AnnouncerState {
  return state.queue.length === 0 ? state : { ...state, queue: [] }
}
