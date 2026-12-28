# @couchpotatoes/engine

The core game engine for [CouchPotatoes](https://couchpotatoes.eigen1.com): game state, turns, moves, validation and seeded randomness.

> ⚠️ **Early skeleton (v0.0.0).** The APIs below are a starting point for the open RFCs: state model ([#1](https://github.com/eigenone/couchpotatoes-oss/issues/1)), turns and phases ([#2](https://github.com/eigenone/couchpotatoes-oss/issues/2)), randomness ([#3](https://github.com/eigenone/couchpotatoes-oss/issues/3)) and move validation ([#4](https://github.com/eigenone/couchpotatoes-oss/issues/4)). Expect breaking changes. Feedback is very welcome.

## Example

```ts
import { createGame, defineGame, invalid, standardDeck, type Card } from '@couchpotatoes/engine'

const highCard = defineGame({
  name: 'High Card',
  players: { min: 2, max: 6 },

  setup: ({ numPlayers, random }) => ({
    deck: random.shuffle(standardDeck()),
    hands: Array.from({ length: numPlayers }, () => [] as Card[]),
  }),

  moves: {
    draw: ({ state, player }) => {
      if (state.hands[player]!.length > 0) return invalid('You already drew a card')
      state.hands[player]!.push(state.deck.pop()!)
    },
  },

  endIf: ({ state }) => {
    if (state.hands.some((h) => h.length === 0)) return undefined
    const best = Math.max(...state.hands.map((h) => h[0]!.rank))
    return { winners: state.hands.flatMap((h, seat) => (h[0]!.rank === best ? [seat] : [])) }
  },
})

const game = createGame(highCard, { numPlayers: 2, seed: 'game-night' })
game.move('draw') // player 0
game.move('draw') // player 1
console.log(game.result) // { winners: [...] }
```

## Concepts

- **`defineGame(def)`** describes a game: player count, `setup`, `moves`, optional `turn` config and `endIf`.
- **Moves** receive a working copy of the state and mutate it. Return `invalid(reason)` to reject a move (optionally `invalid(reason, 'not-your-turn')` to add a stable `code` that UIs and bots can branch on; the engine itself uses `'unknown-move'` and `'game-over'`); a rejected move leaves no trace.
- **Validation and legal moves**: `game.validate(name, ...args)` dry-runs a move and returns `{ ok }` or `{ ok: false, reason }` without changing anything. Add an optional `candidates({ state, player, numPlayers })` to your game that proposes moves worth trying, and `game.legalMoves()` returns the ones that pass the moves' own validation, ready for highlighting playable cards or driving a bot.
- **Turns** pass automatically after `turn.movesPerTurn` moves (default 1), `clockwise` (default) or `counterclockwise`. `turn.order` can also be a function `(state, { currentPlayer, numPlayers, turn }) => seat` for skips, reversals or "highest card leads"; it runs when a turn ends and may update the state (e.g. clear a skip flag). A move can end its turn early by calling `endTurn()` from its context (ignored if the move is rejected), and `turn.movesPerTurn: Infinity` gives open-ended turns that a move such as `pass` ends itself.
- **Phases**: an optional `phases` map names sections of the game (e.g. `auction`, `play`, `scoring`); the game starts in the first one and `game.phase` (also in `game.view(player).phase`) says where it is. Each phase can list the `moves` it allows (anything else is rejected with code `'wrong-phase'`), override the `turn` config, and set `endIf({ state, numPlayers })` plus `next` (a phase name or `(state) => name`; default is the next phase in order, and the last phase stays put). Ending a phase also ends the current turn. Games without `phases` behave as before.
- **Seeded randomness**: `random.d6()`, `random.roll(2, 6)`, `random.shuffle(items)`, `random.pick(items)`. The engine never uses `Math.random()`.
- **Player views**: add an optional `playerView(state, player)` to your game to hide private information (e.g. turn opponents' hands into counts). `game.view(player)` returns `{ state, currentPlayer, turn, numPlayers, log, result }` with the state filtered for that player, or the full state if the game defines no `playerView`. `playerView` gets a copy, so it can't change the real game. The view never includes the seed while the game is in progress; once it is over the view has a `seed`, so `replay(def, { numPlayers, seed, log })` reproduces the finished game.
- **Replays**: `replay(def, { numPlayers, seed, log })` rebuilds a game exactly from its seed and move log.
- **Random playouts**: `playRandomGame(def, { numPlayers, seed, maxMoves? })` plays a game by picking uniformly among `legalMoves()` with its own seeded stream, and returns `{ game, outcome }` where `outcome` is `"finished"`, `"stuck"` (no legal moves) or `"max-moves"` (default limit 10,000). The same seed gives the same game, and `game.log` works with `replay()`. Use it to fuzz rules and assert that games always terminate.

## Randomness

All randomness comes from a seeded generator ([mulberry32](https://github.com/bryc/code/blob/master/jshash/PRNGs.md)), never `Math.random()`. The same seed and the same calls always give the same results, on every platform and release (pinned by tests). It is fast and fair for games but **not cryptographically secure**. Numeric seeds must be integers from 0 to 2^32 - 1; `NaN`, fractions, negatives and larger values throw a `RangeError` instead of silently aliasing another seed (use a string seed for arbitrary values).

```ts
import { createRandom } from '@couchpotatoes/engine'

const random = createRandom('game-night') // string, or integer 0 to 2^32 - 1

random.d6()                    // 1-6
random.roll(2, 6)              // 2d6 -> e.g. [3, 5]
random.int(1, 20)              // d20, no modulo bias
random.shuffle([1, 2, 3, 4])   // new array, Fisher-Yates; input untouched
random.pick(['rock', 'paper', 'scissors'])

// Deal from the top (end) of a deck (import { cardName, cut, deal, draw, groupCards, indexOfCard, isCard, peek, recycle, sameCard, sortCards, standardDeck, take }); throws if the deck is too small:
const { hands, rest } = deal(random.shuffle(standardDeck()), 4, 5)
standardDeck({ decks: 2 })     // 104 cards for double-deck games; decks must be a positive integer

// Later, draw cards from the same end (topmost first); also throws if there are too few:
const { drawn, rest: stock } = draw(rest, 2)

// Look at the top card of a pile without removing it (undefined when empty):
peek(rest)

// Group a hand by rank or suit to spot pairs, sets and flushes (Map, keys in first-seen order):
const sevens = groupCards(hands[0]!, 'rank').get(7) // Card[] | undefined

// Sort a hand for display (suit then rank by default; options: by, suitOrder, rankOrder: ACE_HIGH):
const tidy = sortCards(hands[0]!)

// Pull one card out of a hand by index; the input is not modified (throws RangeError on a bad index):
const { taken, rest: others } = take(tidy, 0)

// Cut the deck: move the top 10 cards under the rest (returns a new array):
const cutDeck = cut(stock, 10)

// When the stock runs out, shuffle the discard pile into a new stock, keeping the top card showing:
const { stock: fresh, discard: pile } = recycle(discardPile, random)

// Compare cards by value, not identity (true when suit and rank match):
sameCard(taken, { suit: 'hearts', rank: 12 })

// Find a card in a hand by value (-1 when absent), e.g. to feed take():
indexOfCard(hand, { suit: 'hearts', rank: 12 })

// Check a card argument from a UI or the network before trusting it (a type guard):
isCard({ suit: 'hearts', rank: 12 }) // true; false for rank 14, an unknown suit, null...

// Plain-English name for logs and screen readers:
cardName(taken) // e.g. "Queen of hearts"

// Save and restore mid-game (for example in a snapshot):
const saved = random.getState()
const resumed = createRandom('game-night', saved) // continues the same sequence
// state must be an integer from 0 to 2^32 - 1, otherwise createRandom throws a RangeError
```

Inside a game, `setup` receives a `random` already seeded from `createGame(def, { seed })`.

## License

MIT
