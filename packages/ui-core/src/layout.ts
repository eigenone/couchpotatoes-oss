/**
 * Hand layout math: where each card of a straight or fanned hand sits.
 *
 * Pure functions with no DOM access. Positions are in CSS pixels relative to the top-left of the
 * hand container; rotation is in degrees (positive is clockwise) around the card's centre.
 * Cards are laid out left to right in hand order, and `z` increases in the same direction so
 * later cards overlap earlier ones. For right-to-left UIs, mirror `x` and `rotation` yourself.
 */

export type HandLayoutMode = 'straight' | 'fan'

export interface HandLayoutOptions {
  /** Number of cards in the hand. */
  count: number
  /** Available width of the container in pixels. */
  width: number
  /** Width of one card in pixels. */
  cardWidth: number
  /** `'straight'` (default) lays cards in a row; `'fan'` also rotates them along an arc. */
  mode?: HandLayoutMode
  /** Preferred space between cards when they all fit without overlapping. Default 8. */
  gap?: number
  /** Smallest horizontal distance between neighbouring cards, so every card keeps a visible edge. Default 16. */
  minStep?: number
  /** Rotation in degrees between neighbouring cards in `'fan'` mode. Default 4. */
  fanAngle?: number
  /** Largest rotation of the outermost cards in `'fan'` mode, in degrees. Default 24. */
  maxFanAngle?: number
  /** Vertical drop of the outermost cards in `'fan'` mode, in pixels. Default 16. */
  arcDepth?: number
}

export interface CardPlacement {
  /** Left edge of the card in pixels. */
  readonly x: number
  /** Top offset in pixels; 0 for the highest card. Only non-zero in `'fan'` mode. */
  readonly y: number
  /** Rotation in degrees around the card centre. */
  readonly rotation: number
  /** Stacking order; later cards are on top. */
  readonly z: number
}

export interface HandLayout {
  readonly cards: readonly CardPlacement[]
  /** Horizontal distance between neighbouring cards, in pixels. */
  readonly step: number
  /** True when cards overlap because the hand does not fit at full spacing. */
  readonly overlapping: boolean
  /** Width actually used by the cards, in pixels. May exceed `width` if `minStep` forces it. */
  readonly contentWidth: number
}

function finite(name: string, value: number, min: number): void {
  if (!Number.isFinite(value) || value < min) {
    throw new RangeError(`${name} must be a finite number >= ${min}, got ${value}`)
  }
}

/**
 * Compute card placements for a hand. Cards are centred when they fit, then overlap evenly as
 * the hand grows or the container shrinks, but never closer than `minStep`; below that the
 * content is wider than the container and the caller should scroll it.
 */
export function layoutHand(options: HandLayoutOptions): HandLayout {
  const {
    count,
    width,
    cardWidth,
    mode = 'straight',
    gap = 8,
    minStep = 16,
    fanAngle = 4,
    maxFanAngle = 24,
    arcDepth = 16,
  } = options
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError(`count must be a non-negative integer, got ${count}`)
  }
  finite('width', width, 0)
  finite('cardWidth', cardWidth, 0)
  finite('gap', gap, 0)
  finite('minStep', minStep, 0)
  finite('fanAngle', fanAngle, 0)
  finite('maxFanAngle', maxFanAngle, 0)
  finite('arcDepth', arcDepth, 0)

  if (count === 0) return { cards: [], step: cardWidth + gap, overlapping: false, contentWidth: 0 }

  const preferred = cardWidth + gap
  const fitting = count > 1 ? (width - cardWidth) / (count - 1) : preferred
  const step = count > 1 ? Math.max(Math.min(preferred, fitting), minStep) : preferred
  const contentWidth = cardWidth + (count - 1) * step
  const left = Math.max(0, (width - contentWidth) / 2)

  // Total spread of the fan, capped so large hands do not curl over.
  const spread = Math.min(fanAngle * (count - 1), maxFanAngle * 2)
  const cards: CardPlacement[] = []
  for (let i = 0; i < count; i++) {
    // t runs from -1 (first card) to 1 (last card); a single card sits at 0.
    const t = count > 1 ? (2 * i) / (count - 1) - 1 : 0
    const fan = mode === 'fan'
    cards.push({
      x: round(left + i * step),
      y: fan ? round(arcDepth * t * t) : 0,
      rotation: fan ? round((spread / 2) * t) : 0,
      z: i,
    })
  }
  return { cards, step: round(step), overlapping: step < preferred, contentWidth: round(contentWidth) }
}

function round(n: number): number {
  // Avoid -0 and floating noise so layouts compare cleanly and render stably.
  return Math.round(n * 100) / 100 + 0
}
