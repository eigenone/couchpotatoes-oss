# @couchpotatoes/react

Accessible React card components for CouchPotatoes games, built on [`@couchpotatoes/ui-core`](../ui-core). React is a peer dependency. Design decisions are recorded on [#6](https://github.com/eigenone/couchpotatoes-oss/issues/6); progress is tracked in [#27](https://github.com/eigenone/couchpotatoes-oss/issues/27).

> ⚠️ **Early.** `Card` and `Hand` exist so far. `Deck`, `Pile`, the live-region announcer and a demo page are still to come.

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

The hand is one tab stop. Arrow keys, Home and End move focus; Enter or Space selects the focused card and activating it again plays it (`selectionMode="multi"`: Space toggles, Enter plays the selection); Escape clears the selection and then calls `onCancel`. Clicks do the same. It is exposed as a listbox of options named like "Queen of hearts"; pass `direction="rtl"` to swap the left and right arrows.

## Card

```tsx
import { Card } from '@couchpotatoes/react'
import '@couchpotatoes/react/styles.css'

<Card card={{ suit: 'hearts', rank: 12 }} />          // "Queen of hearts"
<Card card={{ suit: 'spades', rank: 1 }} faceUp={false} /> // "Face-down card"
<Card faceUp={false} label="Opponent card" />         // identity unknown, e.g. from a player view
```

A face-down card never puts its suit or rank in the DOM or its accessible name, so it is safe to render from a per-player view. Pass `renderFace` / `renderBack` to replace the plain default face and back.

## Theming

Override CSS custom properties on any ancestor: `--cp-card-width`, `--cp-card-ratio`, `--cp-card-bg`, `--cp-card-fg`, `--cp-card-red`, `--cp-card-border`, `--cp-card-back-bg` and `--cp-card-radius`.
