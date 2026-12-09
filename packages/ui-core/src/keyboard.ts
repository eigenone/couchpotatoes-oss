import { clearSelection, moveFocus, toggleSelected, type FocusTarget, type HandState } from './hand.js'

/** What a key press means for a hand, independent of any framework. */
export type KeyIntent =
  | { readonly type: 'focus'; readonly target: FocusTarget }
  | { readonly type: 'activate'; readonly key: 'Enter' | ' ' }
  | { readonly type: 'cancel' }

export interface KeyboardOptions {
  /** Reading direction. In `rtl` the left and right arrows swap. Default `ltr`. */
  readonly direction?: 'ltr' | 'rtl'
}

/**
 * Map a `KeyboardEvent.key` value to an intent, or `null` for keys a hand ignores.
 * Left/Right (or Up/Down) move focus, Home/End jump to the ends, Enter and Space activate
 * the focused card and Escape cancels.
 */
export function keyToIntent(key: string, options: KeyboardOptions = {}): KeyIntent | null {
  const rtl = options.direction === 'rtl'
  switch (key) {
    case 'ArrowLeft':
      return { type: 'focus', target: rtl ? 'next' : 'previous' }
    case 'ArrowRight':
      return { type: 'focus', target: rtl ? 'previous' : 'next' }
    case 'ArrowUp':
      return { type: 'focus', target: 'previous' }
    case 'ArrowDown':
      return { type: 'focus', target: 'next' }
    case 'Home':
      return { type: 'focus', target: 'first' }
    case 'End':
      return { type: 'focus', target: 'last' }
    case 'Enter':
    case ' ':
      return { type: 'activate', key: key }
    case 'Escape':
      return { type: 'cancel' }
    default:
      return null
  }
}

/** What the game should do as a result of a key press, beyond updating the hand state. */
export type HandEvent =
  | { readonly type: 'play'; readonly indexes: readonly number[] }
  | { readonly type: 'cancel' }

export interface HandResult {
  readonly state: HandState
  /** Set when the key press asks the game to act. */
  readonly event?: HandEvent
}

/**
 * Apply an intent to a hand.
 *
 * - `single` mode: Enter or Space selects the focused card; activating the selected card again
 *   asks to play it.
 * - `multi` mode: Space toggles the focused card; Enter asks to play the selection (or the
 *   focused card if nothing is selected).
 * - Escape clears the selection; with nothing selected it emits `cancel` so the caller can
 *   close a surrounding menu or prompt.
 */
export function applyIntent(state: HandState, intent: KeyIntent): HandResult {
  if (state.count === 0) return { state }
  switch (intent.type) {
    case 'focus':
      return { state: moveFocus(state, intent.target) }
    case 'cancel':
      return state.selected.length > 0 ? { state: clearSelection(state) } : { state, event: { type: 'cancel' } }
    case 'activate': {
      if (state.mode === 'single') {
        if (state.selected.includes(state.focus)) {
          return { state: clearSelection(state), event: { type: 'play', indexes: [state.focus] } }
        }
        return { state: toggleSelected(state) }
      }
      if (intent.key === ' ') return { state: toggleSelected(state) }
      const indexes = state.selected.length > 0 ? state.selected : [state.focus]
      return { state: clearSelection(state), event: { type: 'play', indexes } }
    }
  }
}
