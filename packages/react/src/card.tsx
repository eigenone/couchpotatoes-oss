import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'

/** Matches the longest flip animation in styles.css. */
const FLIP_MS = 240

/** Structurally compatible with the engine's `Card` (rank 1 = Ace, 11-13 = J, Q, K). */
export interface PlayingCard {
  readonly suit: 'clubs' | 'diamonds' | 'hearts' | 'spades'
  readonly rank: number
}

const SUIT_SYMBOLS = { clubs: '♣', diamonds: '♦', hearts: '♥', spades: '♠' } as const
const RANK_SHORT: Readonly<Record<number, string>> = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' }
const RANK_NAMES: Readonly<Record<number, string>> = { 1: 'Ace', 11: 'Jack', 12: 'Queen', 13: 'King' }

/** Spoken name of a card, e.g. "Queen of hearts". */
export function cardLabel(card: PlayingCard): string {
  return `${RANK_NAMES[card.rank] ?? card.rank} of ${card.suit}`
}

/** Visible text of the default face, e.g. "K♣". */
export function cardFaceText(card: PlayingCard): string {
  return `${RANK_SHORT[card.rank] ?? card.rank}${SUIT_SYMBOLS[card.suit]}`
}

/** The plain default face: rank and suit as text plus the suit symbol, hidden from assistive tech. */
export function DefaultFace({ card }: { card: PlayingCard }) {
  const rank = RANK_SHORT[card.rank] ?? String(card.rank)
  return (
    <span className="cp-card__face-default" data-suit={card.suit} aria-hidden="true">
      <span className="cp-card__rank">{rank}</span>
      <span className="cp-card__suit">{SUIT_SYMBOLS[card.suit]}</span>
    </span>
  )
}

export interface CardProps {
  /** The card to show. Leave it out for a card whose identity is hidden (for example an opponent's). */
  card?: PlayingCard | undefined
  /** Whether the face is showing. Defaults to true when `card` is given. */
  faceUp?: boolean
  /** Replaces the default face. */
  renderFace?: ((card: PlayingCard) => ReactNode) | undefined
  /** Replaces the default card back. */
  renderBack?: (() => ReactNode) | undefined
  /** Accessible name override. Defaults to "Queen of hearts" face up and "Face-down card" otherwise. */
  label?: string
  className?: string
  style?: CSSProperties
}

/**
 * A single card. Face and back are both rendered into the DOM so a CSS transform can flip
 * between them; only the visible side is exposed to assistive technology, through the
 * element's accessible name, so a hidden card never leaks its identity.
 */
export function Card({ card, faceUp, renderFace, renderBack, label, className, style }: CardProps) {
  const showFace = card !== undefined && (faceUp ?? true)
  const name = label ?? (showFace ? cardLabel(card) : 'Face-down card')
  // Flip when the visible side changes after mount. CSS turns `data-flipping` into a scale
  // (or, under prefers-reduced-motion, a fade); a timer clears it once the animation is over.
  const [flipping, setFlipping] = useState(false)
  const previous = useRef(showFace)
  useEffect(() => {
    if (previous.current !== showFace) {
      previous.current = showFace
      setFlipping(true)
    }
  }, [showFace])
  useEffect(() => {
    if (!flipping) return
    const timer = setTimeout(() => setFlipping(false), FLIP_MS)
    return () => clearTimeout(timer)
  }, [flipping])
  return (
    <div
      role="img"
      aria-label={name}
      className={className ? `cp-card ${className}` : 'cp-card'}
      data-face={showFace ? 'up' : 'down'}
      data-flipping={flipping ? 'true' : undefined}
      style={style}
    >
      {showFace ? (
        <span className="cp-card__front">{renderFace ? renderFace(card) : <DefaultFace card={card} />}</span>
      ) : (
        <span className="cp-card__back" aria-hidden="true">
          {renderBack?.()}
        </span>
      )}
    </div>
  )
}
