/** Where a card sits in a hand, in the same units `layoutHand` returns. */
export interface Placement {
  x: number
  y: number
  rotation: number
}

/** Duration of the hand FLIP animations; keep in step with the reduced-motion fade in styles.css. */
export const FLIP_DURATION_MS = 200

function transformOf(p: Placement, dx = 0, dy = 0): string {
  const move = dx !== 0 || dy !== 0 ? `translate(${dx}px, ${dy}px) ` : ''
  return `${move}rotate(${p.rotation}deg)`
}

/**
 * Keyframes that move a card from where it was to where it now is (the FLIP "invert and play"
 * step). The element is already at `next`, so the animation starts offset by the difference and
 * ends at rest. With `reduceMotion` the card fades instead of travelling. Returns `undefined`
 * when nothing changed. A card with no `prev` is new to the hand and eases in from below.
 */
export function flipKeyframes(
  prev: Placement | undefined,
  next: Placement,
  reduceMotion: boolean,
): Keyframe[] | undefined {
  if (prev && prev.x === next.x && prev.y === next.y && prev.rotation === next.rotation) return undefined
  if (reduceMotion) return [{ opacity: 0.4 }, { opacity: 1 }]
  if (!prev) return [{ opacity: 0, transform: transformOf(next, 0, 12) }, { opacity: 1, transform: transformOf(next) }]
  return [{ transform: transformOf(prev, prev.x - next.x, prev.y - next.y) }, { transform: transformOf(next) }]
}
