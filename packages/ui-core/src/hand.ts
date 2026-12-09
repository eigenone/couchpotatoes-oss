/**
 * Focus and selection state for a hand of cards.
 *
 * A hand is a single tab stop: exactly one card (the `focus` index) is reachable with Tab,
 * and arrow keys move focus between cards (roving tabindex). All functions are pure and
 * return a new state, so any renderer can hold the state however it likes.
 */

export type SelectionMode = 'single' | 'multi'

export interface HandState {
  /** Number of cards in the hand. */
  readonly count: number
  /** Index of the card that has focus. Always 0 for an empty hand. */
  readonly focus: number
  /** Selected card indexes, ascending. At most one in `single` mode. */
  readonly selected: readonly number[]
  readonly mode: SelectionMode
}

export type FocusTarget = 'previous' | 'next' | 'first' | 'last'

export interface HandOptions {
  count: number
  mode?: SelectionMode
  focus?: number
}

function clampIndex(index: number, count: number): number {
  if (count <= 0) return 0
  return Math.min(Math.max(Math.trunc(index), 0), count - 1)
}

export function createHand(options: HandOptions): HandState {
  const { count, mode = 'single', focus = 0 } = options
  if (!Number.isInteger(count) || count < 0) throw new RangeError(`count must be a non-negative integer, got ${count}`)
  return { count, focus: clampIndex(focus, count), selected: [], mode }
}

/** Move focus. Focus stops at the first and last card rather than wrapping. */
export function moveFocus(state: HandState, target: FocusTarget): HandState {
  const next =
    target === 'first' ? 0 : target === 'last' ? state.count - 1 : state.focus + (target === 'next' ? 1 : -1)
  return { ...state, focus: clampIndex(next, state.count) }
}

/** Focus a specific card, for example after a pointer click. Out-of-range indexes are clamped. */
export function focusCard(state: HandState, index: number): HandState {
  return { ...state, focus: clampIndex(index, state.count) }
}

export function isSelected(state: HandState, index: number): boolean {
  return state.selected.includes(index)
}

/**
 * Toggle selection of a card (the focused one by default). In `single` mode selecting a card
 * replaces any other selection; selecting the selected card again clears it.
 */
export function toggleSelected(state: HandState, index: number = state.focus): HandState {
  if (state.count === 0 || index < 0 || index >= state.count || !Number.isInteger(index)) return state
  if (isSelected(state, index)) return { ...state, selected: state.selected.filter((i) => i !== index) }
  const selected = state.mode === 'single' ? [index] : [...state.selected, index].sort((a, b) => a - b)
  return { ...state, selected }
}

export function clearSelection(state: HandState): HandState {
  return state.selected.length === 0 ? state : { ...state, selected: [] }
}

/**
 * Resize the hand after cards were drawn or played. Focus is kept on the same index where
 * possible (so the next card takes the place of a played one) and selections that no longer
 * exist are dropped.
 */
export function setCount(state: HandState, count: number): HandState {
  if (!Number.isInteger(count) || count < 0) throw new RangeError(`count must be a non-negative integer, got ${count}`)
  return {
    ...state,
    count,
    focus: clampIndex(state.focus, count),
    selected: state.selected.filter((i) => i < count),
  }
}

/** The `tabindex` for a card: 0 for the focused card, -1 for all others (roving tabindex). */
export function tabIndexFor(state: HandState, index: number): 0 | -1 {
  return index === state.focus ? 0 : -1
}
