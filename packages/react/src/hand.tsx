import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  applyIntent,
  createHand,
  focusCard,
  isSelected,
  keyToIntent,
  cancelDrag,
  idleDrag,
  layoutHand,
  moveDrag,
  pressCard,
  releaseDrag,
  setCount,
  tabIndexFor,
  type DragState,
  type DropTarget,
  type HandLayoutMode,
  type PlayIntent,
  type SelectionMode,
} from '@couchpotatoes/ui-core'
import { FLIP_DURATION_MS, flipKeyframes, type Placement } from './flip.js'
import { TRAVEL_DURATION_MS, centreOf, land, launch, travelKeyframes } from './travel.js'
import { Card, cardFaceText, cardLabel, type CardProps, type PlayingCard } from './card.js'

export interface HandProps {
  /** The cards in hand order. An `undefined` entry is a card whose identity is hidden. */
  cards: readonly (PlayingCard | undefined)[]
  /** Accessible name of the hand, for example "Your hand". */
  label: string
  /** Whether the cards are showing their faces. Defaults to true. */
  faceUp?: boolean
  /** `'single'` (default): select a card, then activate it again to play. `'multi'`: Space toggles, Enter plays the selection. */
  selectionMode?: SelectionMode
  /** `'straight'` (default) or `'fan'`. */
  layout?: HandLayoutMode
  /** Reading direction; in `rtl` the left and right arrow keys swap. */
  direction?: 'ltr' | 'rtl'
  /** Called with the indexes of the cards the player chose to play, by keyboard or click. */
  onPlay?: (indexes: readonly number[]) => void
  /** Called when Escape is pressed with nothing selected. */
  onCancel?: () => void
  /**
   * Called when a card is dragged and released over a drop target, with the same `PlayIntent`
   * shape the keyboard produces. Drop targets are elements carrying `data-drop-target="<id>"`
   * (see `Pile`'s `dropTarget`). Releasing anywhere else returns the card to the hand.
   */
  onDrop?: (intent: PlayIntent) => void
  /**
   * Called with the index of the card when a press turns into a drag, and with `null` when the
   * drag ends (dropped, released elsewhere or cancelled). Use it to highlight only the drop
   * targets the dragged card can legally go to. Requires `onDrop`.
   */
  onDragChange?: (index: number | null) => void
  /** Width of one card in pixels, used for layout. Default 72. */
  cardWidth?: number
  /** Container width in pixels. Measured from the element when omitted. */
  width?: number
  renderFace?: CardProps['renderFace']
  renderBack?: CardProps['renderBack']
  className?: string
}

const CARD_RATIO = 1.4

/**
 * A hand of cards that is one tab stop: arrow keys move between cards, Enter/Space select and
 * play (see `@couchpotatoes/ui-core`), and the same actions work with a click. Exposed to
 * assistive technology as a listbox of options; hidden cards are announced as "Face-down card".
 */
export function Hand({
  cards,
  label,
  faceUp = true,
  selectionMode = 'single',
  layout = 'straight',
  direction = 'ltr',
  onPlay,
  onCancel,
  onDrop,
  onDragChange,
  cardWidth = 72,
  width,
  renderFace,
  renderBack,
  className,
}: HandProps) {
  const [raw, setRaw] = useState(() => createHand({ count: cards.length, mode: selectionMode }))
  const state = raw.count === cards.length && raw.mode === selectionMode ? raw : setCount({ ...raw, mode: selectionMode }, cards.length)
  const items = useRef<(HTMLDivElement | null)[]>([])
  const container = useRef<HTMLDivElement | null>(null)
  const [measured, setMeasured] = useState(0)

  useLayoutEffect(() => {
    const el = container.current
    if (width !== undefined || !el) return
    const update = () => setMeasured(el.clientWidth)
    update()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [width])

  const available = width ?? measured
  const placed = layoutHand({ count: cards.length, width: available, cardWidth, mode: layout })
  const cardHeight = cardWidth * CARD_RATIO
  const arc = placed.cards.reduce((max, c) => Math.max(max, c.y), 0)

  // FLIP: remember where each card was, and when the layout changes (a card is drawn or played,
  // the width changes) animate every card from its old spot to its new one. Nothing animates on
  // the first render. Under prefers-reduced-motion the cards fade instead of moving.
  const previous = useRef<Placement[] | null>(null)
  useLayoutEffect(() => {
    const before = previous.current
    previous.current = placed.cards.map((c) => ({ x: c.x, y: c.y, rotation: c.rotation }))
    if (!before) return
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
    // A card drawn from a Deck travels from the deck instead of easing in from below.
    const drawnFrom = placed.cards.length > before.length ? land('hand') : undefined
    placed.cards.forEach((c, i) => {
      const el = items.current[i]
      if (!el || typeof el.animate !== 'function') return
      const to = drawnFrom && !before[i] ? centreOf(el) : undefined
      if (drawnFrom && to) {
        el.animate(travelKeyframes(drawnFrom, to, reduce, c.rotation), { duration: reduce ? 160 : TRAVEL_DURATION_MS, easing: 'ease-out' })
        return
      }
      const frames = flipKeyframes(before[i], c, reduce)
      if (frames) el.animate(frames, { duration: reduce ? 160 : FLIP_DURATION_MS, easing: 'ease-out' })
    })
  })

  // Pointer drag: a press becomes a drag after a few pixels of travel; releasing over an element
  // with data-drop-target yields a play intent. Clicks that end a drag are swallowed.
  const [drag, setDrag] = useState<DragState>(idleDrag)
  const dragRef = useRef<DragState>(idleDrag)
  const dragged = useRef(false)
  const dragging = drag.status !== 'idle'
  const onDropRef = useRef(onDrop)
  onDropRef.current = onDrop
  const onDragChangeRef = useRef(onDragChange)
  onDragChangeRef.current = onDragChange

  useEffect(() => {
    if (!dragging) return
    const update = (next: DragState) => {
      const before = dragRef.current
      dragRef.current = next
      setDrag(next)
      if (next.status === 'dragging' && before.status !== 'dragging') onDragChangeRef.current?.(next.index)
      else if (next.status !== 'dragging' && before.status === 'dragging') onDragChangeRef.current?.(null)
    }
    const targets = (): DropTarget[] =>
      Array.from(document.querySelectorAll<HTMLElement>('[data-drop-target]')).map((el) => {
        const r = el.getBoundingClientRect()
        return { id: el.dataset.dropTarget ?? '', x: r.left, y: r.top, width: r.width, height: r.height }
      })
    const move = (e: PointerEvent) => {
      const next = moveDrag(dragRef.current, { x: e.clientX, y: e.clientY }, targets())
      if (next.status === 'dragging') dragged.current = true
      update(next)
    }
    const up = () => {
      const result = releaseDrag(dragRef.current)
      update(result.state)
      if (result.intent) onDropRef.current?.(result.intent)
    }
    const cancel = () => update(cancelDrag())
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cancel()
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', cancel)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', cancel)
      window.removeEventListener('keydown', key)
    }
  }, [dragging])

  function onPointerDown(index: number, e: React.PointerEvent) {
    if (!onDrop || (e.pointerType === 'mouse' && e.button !== 0) || cards[index] === undefined) return
    dragged.current = false
    const next = pressCard(index, { x: e.clientX, y: e.clientY })
    dragRef.current = next
    setDrag(next)
  }

  function act(next: typeof state, event: ReturnType<typeof applyIntent>['event']) {
    setRaw(next)
    if (event?.type === 'play') {
      launch('pile', centreOf(items.current[event.indexes[0] ?? -1]))
      onPlay?.(event.indexes)
    }
    else if (event?.type === 'cancel') onCancel?.()
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const intent = keyToIntent(e.key, { direction })
    if (!intent) return
    e.preventDefault()
    const result = applyIntent(state, intent)
    items.current[result.state.focus]?.focus()
    act(result.state, result.event)
  }

  function onClick(index: number) {
    if (dragged.current) {
      dragged.current = false
      return
    }
    const key = selectionMode === 'multi' ? ' ' : 'Enter'
    const result = applyIntent(focusCard(state, index), { type: 'activate', key })
    items.current[index]?.focus()
    act(result.state, result.event)
  }

  const containerStyle: CSSProperties = {
    position: 'relative',
    blockSize: cardHeight + arc,
    minInlineSize: placed.contentWidth,
  }

  return (
    <div
      ref={container}
      role="listbox"
      aria-label={label}
      aria-multiselectable={selectionMode === 'multi' ? true : undefined}
      aria-orientation="horizontal"
      className={className ? `cp-hand ${className}` : 'cp-hand'}
      style={containerStyle}
    >
      {cards.map((card, i): ReactNode => {
        const p = placed.cards[i]
        // WCAG 2.5.3 (Label in Name): with the default face the name starts with the visible text.
        const name =
          card && faceUp
            ? renderFace
              ? cardLabel(card)
              : `${cardFaceText(card)}, ${cardLabel(card)}`
            : 'Face-down card'
        return (
          <div
            key={i}
            ref={(el) => {
              items.current[i] = el
            }}
            role="option"
            aria-selected={isSelected(state, i)}
            aria-label={name}
            tabIndex={tabIndexFor(state, i)}
            data-selected={isSelected(state, i) ? 'true' : undefined}
            className="cp-hand__item"
            style={{
              position: 'absolute',
              insetInlineStart: p?.x ?? 0,
              insetBlockStart: p?.y ?? 0,
              zIndex: p?.z ?? 0,
              transform:
                drag.status === 'dragging' && drag.index === i
                  ? `translate(${drag.point.x - drag.origin.x}px, ${drag.point.y - drag.origin.y}px)`
                  : p && p.rotation !== 0
                    ? `rotate(${p.rotation}deg)`
                    : undefined,
              ...(drag.status === 'dragging' && drag.index === i ? { zIndex: 1000, touchAction: 'none' } : {}),
            }}
            data-dragging={drag.status === 'dragging' && drag.index === i ? 'true' : undefined}
            onPointerDown={(e) => onPointerDown(i, e)}
            onKeyDown={onKeyDown}
            onClick={() => onClick(i)}
            onFocus={() => {
              if (state.focus !== i) setRaw(focusCard(state, i))
            }}
          >
            <span aria-hidden="true">
              <Card
                card={card}
                faceUp={faceUp}
                {...(renderFace ? { renderFace } : {})}
                {...(renderBack ? { renderBack } : {})}
                style={{ '--cp-card-width': `${cardWidth}px` } as CSSProperties}
              />
            </span>
          </div>
        )
      })}
    </div>
  )
}
