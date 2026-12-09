# @couchpotatoes/ui-core

Framework-free UI logic for card games built with CouchPotatoes. It has no runtime dependencies and no DOM access, so any renderer (the planned React package, or your own) can sit on top of it. Design decisions are recorded on [#6](https://github.com/eigenone/couchpotatoes-oss/issues/6); progress is tracked in [#26](https://github.com/eigenone/couchpotatoes-oss/issues/26).

> ⚠️ **Early (v0.0.1).** Hand focus/selection and the keyboard model are in. Hand layout, announcements and drag intents are still to come.

## Hand focus and selection

A hand is one tab stop with a roving tabindex: arrow keys move focus between cards. State is a plain immutable object and every function returns a new one.

```ts
import { applyIntent, createHand, keyToIntent, tabIndexFor } from '@couchpotatoes/ui-core'

let hand = createHand({ count: 5 }) // mode: 'single' (default) or 'multi'

function onKeyDown(event: { key: string }) {
  const intent = keyToIntent(event.key)
  if (!intent) return
  const result = applyIntent(hand, intent)
  hand = result.state
  if (result.event?.type === 'play') playCards(result.event.indexes) // ask the game to act
}

// Render: the focused card gets tabindex 0, all others -1.
const tabindex = (i: number) => tabIndexFor(hand, i)
```

## Keyboard model

| Key | Meaning |
| --- | --- |
| Left / Right (swapped with `direction: 'rtl'`), Up / Down | Move focus to the previous / next card (stops at the ends) |
| Home / End | Focus the first / last card |
| Enter / Space | Single mode: select the focused card, activate it again to play. Multi mode: Space toggles, Enter plays the selection (or the focused card) |
| Escape | Clear the selection; with nothing selected, emit `cancel` |

`keyToIntent` maps a `KeyboardEvent.key` to an intent and `applyIntent` applies it, returning the new state and, when the game should act, a `play` or `cancel` event.

After cards are drawn or played, call `setCount(hand, newCount)` to keep focus in range and drop stale selections.

## Development

```sh
npm run build -w @couchpotatoes/ui-core
npm test
```
