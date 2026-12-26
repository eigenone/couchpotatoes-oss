# Glossary

Plain-language definitions of the terms used across CouchPotatoes docs, issues and code. Terms are listed alphabetically.

Some concepts are still being designed in the open RFCs: the [state model (#1)](https://github.com/eigenone/couchpotatoes-oss/issues/1) and [turns and phases (#2)](https://github.com/eigenone/couchpotatoes-oss/issues/2). Entries marked **(planned)** describe the intended meaning, but the engine has no dedicated API for them yet and the details may change.

### Action
Anything a player can do in a game, in the everyday sense ("play a card", "roll the dice"). In code, an action is expressed as a [move](#move). We use *move* for the engine API and *action* when talking about game rules in general.

### Board
The shared play surface of a game: a grid, a map, a track or a table layout. In the engine a board is just part of the [state](#state), for example a 2D array. **(planned)** Dedicated board components are not designed yet.

### Deck
An ordered stack of cards that players draw from. `standardDeck()` returns a fresh, ordered 52-card deck (`standardDeck({ decks: 2 })` repeats it for double-deck games); shuffle it with `random.shuffle()`. The engine's `deal()`, `draw()`, `cut()` and `recycle()` helpers work on the end of the array as the top of the deck. See also [pile](#pile) and [hand](#hand).

### Drag intent
The game-level request a drag produces, such as "play card 2 onto the pile". Dragging with a pointer and playing with the keyboard both produce the same intent, so the game never needs to know which was used. `@couchpotatoes/ui-core` turns pointer movement and drop-target rectangles into intents.

### FLIP
A technique for animating something that has already moved: measure where it was (*First*) and where it is now (*Last*), then *Invert* the difference with a transform so it appears to still be at the old spot, and *Play* the animation back to zero. `@couchpotatoes/react` uses it to slide cards in a [hand](#hand) to their new positions and to travel a played or drawn card between the hand, the [pile](#pile) and the [deck](#deck). Under [reduced motion](#reduced-motion) it fades instead.

### Game definition
The description of a game, created with `defineGame()`: its name, player count, `setup`, `moves`, optional `turn` settings and `endIf`. A definition holds no running game; `createGame()` turns it into one.

### Hand
The cards (or other items) a player holds. Usually a [private state](#public-vs-private-state) value, one list per [seat](#seat).

In the UI, a hand is also one keyboard tab stop (a *roving tabindex*): arrow keys move focus between cards and Enter/Space select or play. `@couchpotatoes/ui-core` models this focus and selection state, and its `layoutHand` computes where each card of a straight or *fanned* (rotated along an arc) hand sits, overlapping cards evenly when space is tight.

### Legal move
A [move](#move) that is allowed right now, for the current player, in the current state. A move rejects itself by returning `invalid(reason)`. `game.validate(name, ...args)` dry-runs a move without changing anything, and `game.legalMoves()` lists the moves that pass, from the candidates the game proposes. Use it to highlight playable cards or drive a bot.

### Live region
A part of a web page that screen readers read out when its text changes, without moving focus. A *polite* live region (`aria-live="polite"`) waits until the user is idle. Card UIs use one to announce what happened ("Bob played an 8 and called hearts"); the game supplies the text so [hidden information](#public-vs-private-state) stays hidden. `@couchpotatoes/ui-core` provides the announcement queue, and `@couchpotatoes/react` wraps it as `useAnnouncer` and `LiveRegion`.

### Move
A named function in a game definition that changes the [state](#state) on behalf of the current player, such as `draw` or `playCard`. A move works on a copy of the state and is committed only if it succeeds. Returning `invalid(reason)` rejects it and leaves no trace. Every successful move is recorded in the [move log](#move-log).

### Move log
The ordered list of every successful move: which seat made it, its name and its arguments (`game.log`). The log plus the [seed](#seed) is enough to rebuild a game exactly with `replay()`.

### Phase
A named section of a game with its own rules, such as "auction", "play" and "scoring". A game lists its `phases` in order; each can allow only some moves (others are rejected with code `wrong-phase`), change the [turn](#turn) settings, and say when it ends and which phase comes next. `game.phase` reports the current one. See the [engine README](../packages/engine/README.md).

### Pile
An unordered or loosely ordered group of cards on the table, such as a discard pile or a trick. A [deck](#deck) is a pile you draw from. In code, a pile is a plain array in the [state](#state).

### Playout
A game played from start to finish by picking a random legal move each turn, with a seeded generator so the same [seed](#seed) gives the same game. `playRandomGame()` returns the finished game and how it ended (`"finished"`, `"stuck"` or `"max-moves"`). Playouts are used to fuzz a game's rules and check that every game terminates.

### Player
A person (or bot) taking part in a game. A player occupies a [seat](#seat), and the engine identifies them by that seat index.

### Player view
What one [player](#player) is allowed to know about a game: their filtered [state](#state) plus public info such as whose turn it is, the [move log](#move-log) and the result. A game defines `playerView(state, player)` (for example, an opponent's hand becomes a card count) and clients call `game.view(player)`. Games without one show everyone the full state. The [seed](#seed) is left out of every view until the game is over, so nobody can work out the deck order mid-game; afterwards it is included so seed plus log replays the game.

### Public vs private state
*Public* state is information every player may see, such as the cards on the table. *Private* state is information only one player (or nobody) may see, such as a [hand](#hand) or the undrawn [deck](#deck). The engine keeps one state object and a game's `playerView` function decides what each player gets to see of it; see [player view](#player-view).

### Reduced motion
An operating-system setting (the `prefers-reduced-motion` media query) for people who are made uncomfortable by movement on screen. The card components respect it: cards fade in place rather than sliding, spinning or scaling. See [FLIP](#flip).

### Round
**(planned)** A group of [turns](#turn) after which something resets or is scored, for example "everyone has played once". The engine counts turns only; rounds are covered by [#2](https://github.com/eigenone/couchpotatoes-oss/issues/2).

### Seat
A player's position at the table, numbered from 0. Seat 0 goes first. `ctx.player`, `game.currentPlayer` and `GameResult.winners` all use seat indexes.

### Seed
The value (a number or string) that starts the random number generator. The same seed and the same moves always produce the same game, which is what makes [replays](#move-log), tests and server-authoritative multiplayer possible. The engine never uses `Math.random()`.

### State
All the data that describes a game at one moment: decks, hands, the board, scores and so on. It is a plain, serializable object returned by `setup` and changed only by [moves](#move). Reading `game.state` gives you a copy, so changing it does not affect the game.

### Token
A small physical-style game piece: a pawn, a coin, a marker. In the engine a token is just data in the [state](#state), such as a position or a count. **(planned)** Dedicated token and piece types are not designed yet.

### Turn
The period in which one player acts. A turn ends after `turn.movesPerTurn` successful moves (default 1), then play passes clockwise, counterclockwise or to whichever seat a custom `turn.order` function returns (for skips and reversals). A move can end the turn sooner by calling `endTurn()`, and `movesPerTurn: Infinity` leaves it to the game's own "end turn" move. `game.turn` starts at 1 and `game.currentPlayer` is the [seat](#seat) whose turn it is.
