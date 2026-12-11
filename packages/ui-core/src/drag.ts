import type { HandEvent } from './keyboard.js'

/** The game-level request "play these cards onto that target", however it was produced. */
export interface PlayIntent {
  readonly type: 'play'
  /** Hand indexes of the cards to play, in hand order. */
  readonly indexes: readonly number[]
  /** The id of the drop target, for example a pile. */
  readonly target: string
}

export interface Point {
  readonly x: number
  readonly y: number
}

/** A rectangular drop target in the same coordinate space as the pointer. */
export interface DropTarget {
  readonly id: string
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

export interface DragOptions {
  /** Pointer travel in pixels before a press becomes a drag. Default 4. */
  readonly threshold?: number
}

export type DragState =
  | { readonly status: 'idle' }
  | { readonly status: 'pressed'; readonly index: number; readonly origin: Point }
  | { readonly status: 'dragging'; readonly index: number; readonly origin: Point; readonly point: Point; readonly over: string | null }

export interface DragResult {
  readonly state: DragState
  /** Set when releasing over a target asks the game to play the card. */
  readonly intent?: PlayIntent
}

export const idleDrag: DragState = { status: 'idle' }

/** The target under `point`, or `null`. Later targets win when they overlap. */
export function targetAt(targets: readonly DropTarget[], point: Point): string | null {
  for (let i = targets.length - 1; i >= 0; i--) {
    const t = targets[i]!
    if (point.x >= t.x && point.x <= t.x + t.width && point.y >= t.y && point.y <= t.y + t.height) return t.id
  }
  return null
}

/** Begin tracking a pointer press on the card at `index`. */
export function pressCard(index: number, point: Point): DragState {
  return { status: 'pressed', index, origin: point }
}

/** Update a drag for a pointer move. A press only becomes a drag after the threshold. */
export function moveDrag(
  state: DragState,
  point: Point,
  targets: readonly DropTarget[],
  options: DragOptions = {},
): DragState {
  if (state.status === 'idle') return state
  if (state.status === 'pressed') {
    const threshold = options.threshold ?? 4
    if (Math.hypot(point.x - state.origin.x, point.y - state.origin.y) < threshold) return state
  }
  return { status: 'dragging', index: state.index, origin: state.origin, point, over: targetAt(targets, point) }
}

/**
 * Finish a drag on pointer release. Releasing over a target yields a play intent; releasing
 * elsewhere, or without having dragged, yields none so the card returns to the hand.
 */
export function releaseDrag(state: DragState): DragResult {
  if (state.status === 'dragging' && state.over !== null) {
    return { state: idleDrag, intent: { type: 'play', indexes: [state.index], target: state.over } }
  }
  return { state: idleDrag }
}

/** Abandon a drag, for example on Escape or pointer cancel. */
export function cancelDrag(): DragState {
  return idleDrag
}

/**
 * The keyboard equivalent of dropping on `target`: turn a hand's `play` event into the same
 * intent a drag produces, so the game handles one shape whichever way the player played.
 */
export function playIntentFromEvent(event: HandEvent | undefined, target: string): PlayIntent | null {
  if (!event || event.type !== 'play') return null
  return { type: 'play', indexes: [...event.indexes].sort((a, b) => a - b), target }
}
