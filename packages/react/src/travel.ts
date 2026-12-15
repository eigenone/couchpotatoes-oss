/** A point in viewport coordinates, as `getBoundingClientRect` reports them. */
export interface Point {
  x: number
  y: number
}

/** How long a launched card stays claimable; a play older than this is treated as unrelated. */
export const TRAVEL_WINDOW_MS = 1500

/** Duration of a card travelling between a hand, a pile and a deck. */
export const TRAVEL_DURATION_MS = 260

type Target = 'pile' | 'hand'

const launches: Partial<Record<Target, { from: Point; at: number }>> = {}

/** Centre of an element's box, or undefined when it has no layout (for example in jsdom). */
export function centreOf(el: Element | null | undefined): Point | undefined {
  if (!el) return undefined
  const r = el.getBoundingClientRect()
  if (r.width === 0 && r.height === 0) return undefined
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
}

/** Record that a card just left `from` heading for a `target` component (a Hand play, a Deck draw). */
export function launch(target: Target, from: Point | undefined, now = Date.now()): void {
  if (from) launches[target] = { from, at: now }
  else delete launches[target]
}

/** Take the pending launch for `target`, if one is recent enough. A launch is only used once. */
export function land(target: Target, now = Date.now()): Point | undefined {
  const l = launches[target]
  delete launches[target]
  return l && now - l.at <= TRAVEL_WINDOW_MS ? l.from : undefined
}

/**
 * Keyframes for a card arriving at `to` from `from`. The element is already at `to`, so the
 * animation starts offset by the difference and ends at rest. Under `reduceMotion` the card
 * fades in place instead of travelling.
 */
export function travelKeyframes(from: Point, to: Point, reduceMotion: boolean, rotation = 0): Keyframe[] {
  if (reduceMotion) return [{ opacity: 0.4 }, { opacity: 1 }]
  const spin = `rotate(${rotation}deg)`
  return [
    { transform: `translate(${from.x - to.x}px, ${from.y - to.y}px) ${spin}` },
    { transform: spin },
  ]
}
