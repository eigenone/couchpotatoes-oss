import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { Card, cardLabel } from './card.js'
import type { CardProps, PlayingCard } from './card.js'
import { TRAVEL_DURATION_MS, centreOf, land, travelKeyframes } from './travel.js'

export interface PileProps {
  /** The top card, or undefined for an empty pile. */
  top?: PlayingCard | undefined
  /** Cards in the pile. Defaults to 1 when there is a top card, 0 otherwise. */
  count?: number
  /** Name of the pile, used in the accessible name. Defaults to "Discard pile". */
  label?: string
  /** Marks the pile as currently accepting a play, for styling and for drop-target lookups. */
  droppable?: boolean
  /** Makes the pile a drop target for `Hand`'s `onDrop`: the id comes back as `intent.target`. */
  dropTarget?: string
  renderFace?: CardProps['renderFace']
  renderBack?: CardProps['renderBack']
  className?: string
  style?: CSSProperties
}

/**
 * A pile showing only its top card. The accessible name states the top card and the pile size
 * ("Discard pile, top card Queen of hearts, 12 cards"), and is exposed as a group so a change
 * of top card can be announced through the announcer. `droppable` sets `data-droppable`, which
 * is the hook for highlighting a valid target during a play.
 */
export function Pile({ top, count, label = 'Discard pile', droppable, dropTarget, renderFace, renderBack, className, style }: PileProps) {
  const size = Math.max(0, Math.floor(count ?? (top ? 1 : 0)))
  const empty = size === 0 || top === undefined
  const detail = empty ? 'empty' : `top card ${cardLabel(top)}, ${size} ${size === 1 ? 'card' : 'cards'}`
  // A card played from a Hand travels from where it was to the pile. Nothing else animates here.
  const topEl = useRef<HTMLSpanElement | null>(null)
  const seen = useRef<string | null>(null)
  const topName = empty ? null : cardLabel(top)
  useLayoutEffect(() => {
    const changed = seen.current !== null && seen.current !== topName
    seen.current = topName
    const el = topEl.current
    if (!changed || topName === null || !el || typeof el.animate !== 'function') return
    const from = land('pile')
    const to = centreOf(el)
    if (!from || !to) return
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
    el.animate(travelKeyframes(from, to, reduce), { duration: reduce ? 160 : TRAVEL_DURATION_MS, easing: 'ease-out' })
  }, [topName])
  return (
    <div
      role="group"
      aria-label={`${label}, ${detail}`}
      className={className ? `cp-pile ${className}` : 'cp-pile'}
      data-empty={empty}
      data-droppable={droppable ? 'true' : undefined}
      data-drop-target={dropTarget}
      style={style}
    >
      <span ref={topEl} className="cp-pile__top" aria-hidden="true">
        {empty ? null : <Card card={top} renderFace={renderFace} renderBack={renderBack} />}
      </span>
    </div>
  )
}
