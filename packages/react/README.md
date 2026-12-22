# @couchpotatoes/react

Accessible React card components for CouchPotatoes games, built on [`@couchpotatoes/ui-core`](../ui-core). React is a peer dependency. Design decisions are recorded on [#6](https://github.com/eigenone/couchpotatoes-oss/issues/6); progress is tracked in [#27](https://github.com/eigenone/couchpotatoes-oss/issues/27).

> ⚠️ **Early.** `Card`, `Hand`, `Deck`, `Pile` and the live-region announcer (`useAnnouncer`, `LiveRegion`) exist so far. Card flips and `Hand` FLIP transitions (with a fade under `prefers-reduced-motion`) are in; a full Crazy Eights game is covered by a keyboard-only test (`test/crazy-eights.test.tsx`). Axe checks run in both themes (`test/a11y.test.tsx`). Played cards travel from the `Hand` to the `Pile` and drawn cards from the `Deck` to the `Hand`. A browser demo page is still to come.

## Hand

```tsx
import { Hand } from '@couchpotatoes/react'

<Hand
  label="Your hand"
  cards={view.hand}                      // PlayingCard[]; use undefined entries for hidden cards
  layout="fan"                           // or "straight" (default)
  onPlay={(indexes) => play(view.hand[indexes[0]!])}
/>
```

When the layout changes (a card is drawn or removed, the width changes, `layout` switches) each card slides from its old position to its new one with the Web Animations API; new cards ease in from below. Under `prefers-reduced-motion` they fade instead of moving, and nothing animates on first render.

The hand is one tab stop. Arrow keys, Home and End move focus; Enter or Space selects the focused card and activating it again plays it (`selectionMode="multi"`: Space toggles, Enter plays the selection); Escape clears the selection and then calls `onCancel`. Clicks do the same. It is exposed as a listbox of options named like "Q♥, Queen of hearts" (the visible face text first, so speech-input users can target what they see; with a custom `renderFace` the name is just "Queen of hearts"); pass `direction="rtl"` to swap the left and right arrows.

**Drag to play.** Give `Hand` an `onDrop` and cards can also be dragged with the pointer. A press becomes a drag after a few pixels, the card follows the pointer (`data-dragging="true"`), and releasing over an element with `data-drop-target="<id>"` (`<Pile dropTarget="pile" />` sets it) calls `onDrop({ type: 'play', indexes, target })`, the same intent shape `@couchpotatoes/ui-core` produces for the keyboard. Releasing elsewhere, Escape or a pointer cancel returns the card. Keyboard play through `onPlay` is unchanged, so every drag has a keyboard equivalent. `onDragChange(index | null)` reports which card is being dragged (and `null` when the drag ends), so a table can highlight only the targets that card may legally go to, for example `<Pile droppable={dragging !== null && canPlay(dragging)} />`.

## Deck and Pile

```tsx
import { Deck, Pile } from '@couchpotatoes/react'

<Deck count={view.stockCount} onDraw={draw} disabled={!myTurn} />   // "Draw pile, 24 cards, draw"
<Pile top={view.top} count={view.discardCount} droppable={canPlay} /> // "Discard pile, top card Queen of hearts, 12 cards"
```

`Deck` is a native button when `onDraw` is given (Enter and Space work, and it is disabled when empty or `disabled`); without `onDraw` it is a display-only group. `Pile` shows only its top card and sets `data-droppable="true"` while `droppable` is set, as a styling hook for valid play targets. Both put the size in the accessible name and keep individual cards out of the accessibility tree, so neither leaks hidden cards. Override `label` to rename them.

## Travel between components

When a card is played from a `Hand` and the `Pile` then shows a new top card, the pile's top card slides in from where the played card was; when a `Deck` is drawn from and the `Hand` grows, the new card slides in from the deck. This needs no wiring: the components coordinate through a short-lived record of where the card left (valid for 1.5 s, used once). Changes that did not start from a click or key press in these components, such as an opponent's move, are not animated. Under `prefers-reduced-motion` the card fades in place instead of moving.

## Card

```tsx
import { Card } from '@couchpotatoes/react'
import '@couchpotatoes/react/styles.css'

<Card card={{ suit: 'hearts', rank: 12 }} />          // "Queen of hearts"
<Card card={{ suit: 'spades', rank: 1 }} faceUp={false} /> // "Face-down card"
<Card faceUp={false} label="Opponent card" />         // identity unknown, e.g. from a player view
```

A face-down card never puts its suit or rank in the DOM or its accessible name, so it is safe to render from a per-player view. Pass `renderFace` / `renderBack` to replace the plain default face and back.

## Announcements

```tsx
import { LiveRegion, useAnnouncer } from '@couchpotatoes/react'

const { announce, message } = useAnnouncer()
// ...
announce('Bob played the queen of hearts')
<LiveRegion message={message} />
```

`useAnnouncer` wraps the `@couchpotatoes/ui-core` announcer: messages are queued, trimmed, de-duplicated and spoken one at a time, each held for `interval` ms (default 1000) so a burst of events is not collapsed into the last one. `clear()` drops anything waiting. `LiveRegion` is a visually hidden `role="status"` region (polite by default); render it once near the root. Write the message text from the game's per-player view, so hidden cards are never spoken.

## Theming

Override CSS custom properties on any ancestor: `--cp-card-width`, `--cp-card-ratio`, `--cp-card-bg`, `--cp-card-fg`, `--cp-card-red`, `--cp-card-border`, `--cp-card-back-bg` and `--cp-card-radius`.

The default palette has a light and a dark variant, both checked for WCAG AA contrast in the tests (4.5:1 for text, 3:1 for card borders). Dark applies under `prefers-color-scheme: dark`, or whenever an ancestor (usually `<html>`) has `data-theme="dark"`; `data-theme="light"` opts out of the system preference.
