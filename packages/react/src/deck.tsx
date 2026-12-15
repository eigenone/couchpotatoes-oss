import { useRef, type CSSProperties } from 'react'
import { Card } from './card.js'
import type { CardProps } from './card.js'
import { centreOf, launch } from './travel.js'

export interface DeckProps {
  /** Number of cards left. */
  count: number
  /** Called when the player draws. Without it the deck is display-only. */
  onDraw?: () => void
  /** Disable drawing, for example when it is not this player's turn. */
  disabled?: boolean
  /** Name of the pile, used in the accessible name. Defaults to "Draw pile". */
  label?: string
  /** Replaces the default card back. */
  renderBack?: CardProps['renderBack']
  className?: string
  style?: CSSProperties
}

/** Spoken size of a pile, e.g. "1 card" or "24 cards". */
function cards(count: number): string {
  return `${count} ${count === 1 ? 'card' : 'cards'}`
}

/**
 * A face-down stack with a count. With `onDraw` it is a native button, so Enter and Space work
 * and it is a single tab stop; an empty deck is disabled. The count is part of the accessible
 * name, so screen readers hear "Draw pile, 24 cards" without the cards themselves being exposed.
 */
export function Deck({ count, onDraw, disabled, label = 'Draw pile', renderBack, className, style }: DeckProps) {
  const size = Math.max(0, Math.floor(count))
  const name = `${label}, ${size === 0 ? 'empty' : cards(size)}`
  const cls = className ? `cp-deck ${className}` : 'cp-deck'
  const stack = useRef<HTMLSpanElement | null>(null)
  const back = <Card faceUp={false} label="" renderBack={renderBack} />
  const body = (
    <>
      <span ref={stack} className="cp-deck__stack" aria-hidden="true">{size === 0 ? null : back}</span>
      <span className="cp-deck__count" aria-hidden="true">{size}</span>
    </>
  )
  if (!onDraw) {
    return (
      <div role="group" aria-label={name} className={cls} data-empty={size === 0} style={style}>
        {body}
      </div>
    )
  }
  return (
    <button
      type="button"
      className={cls}
      aria-label={size === 0 ? name : `${name}, draw`}
      data-empty={size === 0}
      disabled={disabled || size === 0}
      onClick={() => {
        launch('hand', centreOf(stack.current))
        onDraw()
      }}
      style={style}
    >
      {body}
    </button>
  )
}
