# @couchpotatoes/ui-core

Framework-free UI logic for card games built with CouchPotatoes. It has no runtime dependencies and no DOM access, so any renderer (the planned React package, or your own) can sit on top of it. Design decisions are recorded on [#6](https://github.com/eigenone/couchpotatoes-oss/issues/6); progress is tracked in [#26](https://github.com/eigenone/couchpotatoes-oss/issues/26).

> ⚠️ **Early (v0.0.1).** Hand focus/selection, the keyboard model, hand layout and announcements are in. Drag intents are still to come ([#26](https://github.com/eigenone/couchpotatoes-oss/issues/26)).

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

## Hand layout

`layoutHand` computes where each card sits, in pixels relative to the hand container:

```ts
import { layoutHand } from '@couchpotatoes/ui-core'

const { cards, overlapping, contentWidth } = layoutHand({
  count: 7,
  width: 320, // container width
  cardWidth: 64,
  mode: 'fan', // or 'straight' (default)
})
// cards[i] = { x, y, rotation, z }: left edge, vertical drop, degrees clockwise, stacking order
```

Cards are centred with `gap` between them while they fit, then overlap evenly to fill `width`. They are never packed closer than `minStep`, so on very narrow screens `contentWidth` can exceed `width` and the container should scroll. In `fan` mode cards rotate by `fanAngle` each (capped at `maxFanAngle` for the outermost cards) and the edges drop by `arcDepth`. For right-to-left UIs, mirror `x` and `rotation`.

## Announcements

`announce` queues the text the game supplies for a polite live region (`aria-live="polite"`); the game decides the wording, so hidden information stays hidden. The queue is an immutable state, like the hand:

```ts
import { announce, createAnnouncer, nextAnnouncement } from '@couchpotatoes/ui-core'

let announcer = createAnnouncer({ maxQueue: 20 })
announcer = announce(announcer, 'You drew the 7 of diamonds')
announcer = announce(announcer, 'Bob played an 8 and called hearts')

const { message, state } = nextAnnouncement(announcer) // message: 'You drew the 7 of diamonds'
```

Messages are trimmed, empty ones are ignored, a message identical to the one queued just before it is dropped, and the oldest are discarded past `maxQueue`. `clearAnnouncements` empties the queue. Write each message into the live region when `nextAnnouncement` returns it.

## Drag intent

Pointer drags and the keyboard produce the same `PlayIntent` (`{ type: 'play', indexes, target }`), so a game handles one shape. Drag state is immutable, like the hand; you feed it pointer positions and the rectangles of your drop targets:

```ts
import { moveDrag, pressCard, releaseDrag, playIntentFromEvent, applyIntent, keyToIntent } from '@couchpotatoes/ui-core'

const targets = [{ id: 'pile', x: 100, y: 0, width: 50, height: 70 }]

let drag = pressCard(2, { x: 10, y: 10 })           // pointerdown on the third card
drag = moveDrag(drag, { x: 120, y: 30 }, targets)  // pointermove; `over` is 'pile'
const { intent } = releaseDrag(drag)               // pointerup: { type: 'play', indexes: [2], target: 'pile' }

// Keyboard: Enter twice on the focused card gives the same intent.
const { event } = applyIntent(hand, keyToIntent('Enter')!)
playIntentFromEvent(event, 'pile')
```

A press only becomes a drag after `threshold` pixels (default 4). Releasing outside every target, or without dragging, yields no intent and the card returns to the hand; `cancelDrag()` abandons a drag (Escape, `pointercancel`).

## Development

```sh
npm run build -w @couchpotatoes/ui-core
npm test
```
