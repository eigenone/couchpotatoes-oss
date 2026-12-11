# @couchpotatoes/react

Accessible React card components for CouchPotatoes games, built on [`@couchpotatoes/ui-core`](../ui-core). React is a peer dependency. Design decisions are recorded on [#6](https://github.com/eigenone/couchpotatoes-oss/issues/6); progress is tracked in [#27](https://github.com/eigenone/couchpotatoes-oss/issues/27).

> ⚠️ **Early.** Only `Card` exists so far. `Hand`, `Deck`, `Pile`, the live-region announcer and a demo page are still to come.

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
