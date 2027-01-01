# Crazy Eights example

A complete card game built on [`@couchpotatoes/engine`](../engine), small enough to read in one sitting and meant to be copied as a **starter template**. Crazy Eights is a public-domain, standard-52-card-deck game.

## Rules

- 2 to 4 players. Deal 7 cards each (5 each with three or four players). Flip one card to start the discard pile; the rest is the face-down stock.
- On your turn, **play** a card that matches the top discard by **suit or rank**.
- **8s are wild.** Play one on anything and name the suit the next player must match.
- If you have no playable card, **draw** one card. If it fits, you play it; otherwise your turn ends. (You may not draw while holding a playable card.)
- When the stock runs out, the discard pile (except its top card) is reshuffled into a new stock. If nothing can be drawn and you cannot play, you **pass**.
- The first player to empty their hand wins. If nobody can ever move again, the player(s) with the fewest cards win.

Simplified on purpose: no special cards besides the 8.

## What it demonstrates

| Engine feature | Where |
|---|---|
| State and `setup` with a seeded shuffle | `setup` in [`src/crazy-eights.ts`](src/crazy-eights.ts) |
| Moves that reject with `invalid(reason)` | `play`, `draw`, `pass` |
| Randomness inside a move (recycling the discard pile) | `draw` |
| Open-ended turns with `turn.movesPerTurn: Infinity` and `endTurn()` | `play`, `pass`, and `draw` when the drawn card cannot be played |
| `candidates` and `game.legalMoves()` | bots and UI highlighting |
| `playerView` and `game.view(player)`: your own hand, counts for opponents and the stock | `playerView` |
| `endIf`, including a deadlock rule | `endIf` |
| `playRandomGame()` for seeded bots and full-game tests | [`src/play.ts`](src/play.ts), [`test/crazy-eights.test.ts`](test/crazy-eights.test.ts) |
| `chooseCrazyEightsMove()`, a bot that plays from its own view (used by the browser demo) | [`src/bot.ts`](src/bot.ts), [`test/bot.test.ts`](test/bot.test.ts) |
| `replay()` from seed and move log | [`test/crazy-eights.test.ts`](test/crazy-eights.test.ts) |

## Try it

```sh
npm ci
npm run build
npm run play -w @couchpotatoes/example-crazy-eights -- my-seed 3   # seed, then number of players
```

The demo uses `playRandomGame()` to pick seeded random legal moves, then prints the move log. The same seed and player count give the same game as a test using those settings.

```ts
import { createGame } from '@couchpotatoes/engine'
import { crazyEights } from '@couchpotatoes/example-crazy-eights'

const game = createGame(crazyEights, { numPlayers: 2, seed: 'game-night' })
game.legalMoves()                // e.g. [{ move: 'play', args: [3] }, ...] or [{ move: 'draw', args: [] }]
game.move('play', 0, 'hearts')   // second argument is only needed when playing an 8
```

## Writing a bot

A bot is a function from what one seat can see to one of the legal moves:

```ts
import type { MoveCall } from '@couchpotatoes/engine'
import type { CrazyEightsView } from '@couchpotatoes/example-crazy-eights'

function firstLegal(view: CrazyEightsView, seat: number, legal: readonly MoveCall[]): MoveCall {
  return legal[0]!
}
```

- Get `view` from `game.view(seat).state`. Your own hand is in `view.hands[seat]`; opponents' hands are `null`, so a bot cannot peek, and only `handSizes` tells you how many cards they hold.
- Pick from `game.legalMoves()` and pass the chosen call to `game.move(call.move, ...call.args)`. A `play` call's first argument is an index into your hand; playing an 8 also names the suit.
- `chooseCrazyEightsMove` in [`src/bot.ts`](src/bot.ts) is a worked example.

To measure a bot, add it to `strategies` in [`src/tournament.ts`](src/tournament.ts) and play it against another:

```sh
npm run build
npm run tournament -w @couchpotatoes/example-crazy-eights -- 500 my-seed mybot random   # games, seed, strategy a, strategy b
```

It plays two-player games with alternating seats and prints each strategy's wins. The same arguments always print the same result, so a change in win rate is down to the bot, not luck.

## Using it as a template

Copy this folder, rename the package, and replace `src/crazy-eights.ts` with your own `defineGame(...)`. The engine's state, turn and phase APIs are still under RFC ([#1](https://github.com/eigenone/couchpotatoes-oss/issues/1), [#2](https://github.com/eigenone/couchpotatoes-oss/issues/2)), so expect this example to change with them.
