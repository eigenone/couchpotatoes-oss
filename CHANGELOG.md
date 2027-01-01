# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- `chooseCrazyEightsMove` in the Crazy Eights example: a bot that keeps its 8s back, favours its longest suit and calls the suit it holds most of. It reads only its own view. The browser demo's bots now use it instead of picking at random. (#55)
- Release workflow: an `npm` job publishes `@couchpotatoes/engine`, `ui-core` and `react` to npm with trusted publishing (no stored token, with provenance) after each release, skipping versions already on npm. It stays off until the repository variable `NPM_PUBLISH` is `true`. (#51)

## [0.0.7] - 2026-12-31

### Added

- `chooseCrazyEightsMove` in the Crazy Eights example: a bot that keeps its 8s back, favours its longest suit and calls the suit it holds most of. It reads only its own view. The browser demo's bots now use it instead of picking at random. (#55)
- template-card-game: a new private package with High Card, the smallest complete game on the engine (`defineGame`, `playerView`, `candidates`, `endIf`), tested with a seeded `playRandomGame` termination check for 2-6 players. First step of the starter template; the README follows. (#49)
- template-card-game: a one-screen React `Table` for High Card using `Hand`, `Pile` and `LiveRegion`: keyboard playable, bots answer straight away, each round announced to screen readers. (#49)
- template-card-game: a README with the copy, rename, run steps and what to change first, plus a test that keeps its file and hook references honest. (#49)
- Website: the homepage code sample is now an excerpt of the template's real High Card source (the old one used a `turn` option and a `draw` move that did not exist), and a template test fails if the two drift apart. The root README lists the template. (#49)
- Website: the roadmap marks the starter template as done and links to it, says the demo plays against one to three bots, and leaves the first npm release as next.

## [0.0.6] - 2026-12-30

### Added

- `chooseCrazyEightsMove` in the Crazy Eights example: a bot that keeps its 8s back, favours its longest suit and calls the suit it holds most of. It reads only its own view. The browser demo's bots now use it instead of picking at random. (#55)
- CI: a new `site` job builds the demo and assembles the published website with `scripts/assemble-site.sh`, the same script the Pages workflow deploys with. Pull requests that break the demo build, drop a site file or leave the demo page pointing at a missing script or stylesheet now fail before they reach main. (#46)

## [0.0.5] - 2026-12-29

### Added

- `chooseCrazyEightsMove` in the Crazy Eights example: a bot that keeps its 8s back, favours its longest suit and calls the suit it holds most of. It reads only its own view. The browser demo's bots now use it instead of picking at random. (#55)
- Engine: `sameCard(a, b)` compares two cards by suit and rank, for finding a card in a hand after `deal`, `take` or a restored snapshot. (#39)
- Engine: `peek(pile)` returns the top card of a pile (the end of the array) without removing it, or `undefined` when the pile is empty. (#40)
- Engine: `standardDeck({ decks })` combines several 52-card decks for double-deck and shoe games, throwing a `RangeError` unless `decks` is a positive integer. `standardDeck()` is unchanged. (#41)
- Engine: `groupCards(cards, 'rank' | 'suit')` groups a hand into a `Map` (keys in first-seen order, cards in their original order), for finding pairs, sets and flushes. (#43)
- Engine: `indexOfCard(cards, card)` returns the index of the first card matching by suit and rank, or -1, for turning a picked card into the index `take()` expects. (#44)
- Engine: `isCard(value)` is a type guard for a well-formed card (known suit, integer rank 1-13), for validating card arguments that reach a move from a UI or the network. (#45)
- example-crazy-eights-web: the demo is live at https://couchpotatoes.eigen1.com/play/, deployed by a new Pages workflow that publishes only the website files and the built demo. It now fits phone screens (the hand measures its container instead of a fixed 560px) and links back to the site.
- example-crazy-eights-web: the opponent's hand is drawn face down above the table, so you can see how many cards they hold. It is not focusable and exposes only its card count to screen readers. (#47)
- example-crazy-eights-web: choose 2, 3 or 4 players. Each bot is named by seat ("Bot 2 played the Queen of hearts"), the status line lists every opponent's card count, and the result names the winning bot. (#48)

### Fixed

- example-crazy-eights-web: a bot that drew a playable card kept its turn but never moved again, freezing the game. It now plays on.
- Crazy Eights: rejecting an unplayable card now names the top card in words ("does not match the Queen of hearts") instead of by number ("the 12 of hearts"). The browser demo shows and speaks this reason.

## [0.0.4] - 2026-12-25

### Added

- `chooseCrazyEightsMove` in the Crazy Eights example: a bot that keeps its 8s back, favours its longest suit and calls the suit it holds most of. It reads only its own view. The browser demo's bots now use it instead of picking at random. (#55)
- react: `Hand` accepts `onDrop` for pointer drag-to-play. Dropping a card on an element marked `data-drop-target` (new `Pile` prop `dropTarget`) reports the `PlayIntent` from `@couchpotatoes/ui-core`; Escape or pointer cancel returns the card, and keyboard play is unchanged.
- example-crazy-eights-web: cards can be dragged onto the discard pile to play them. A drop takes the same path as keyboard play (an 8 opens the suit chooser, an illegal card returns with the spoken reason). (#31)
- react: `Hand` accepts `onDragChange`, called with the dragged card's index when a drag starts and `null` when it ends, so tables can highlight only legal drop targets.
- example-crazy-eights-web: the discard pile is highlighted only while you drag a card that can legally be played. (#31)
- Engine: `deal(deck, numHands, handSize)` deals hands from the top (end) of a deck and returns `{ hands, rest }`, throwing instead of dealing short hands. Crazy Eights uses it for setup.
- Engine: `sortCards(cards, options?)` returns a sorted copy of a hand for display (suit then rank by default; `by`, `suitOrder`, `rankOrder` and an exported `ACE_HIGH` order are options). (#33)
- Engine: `draw(deck, count)` takes cards from the top (end) of a deck and returns `{ drawn, rest }`, throwing instead of drawing short. (#34)
- Engine: `cardName(card)` returns a card's plain-English name ("Queen of hearts", "7 of clubs") for logs and messages. The Crazy Eights bot demo uses it. (#36)
- Engine: `take(items, index)` removes one card from a hand by index and returns `{ taken, rest }` without modifying the input, throwing on a bad index. (#37)
- Engine: `cut(deck, index)` cuts a deck by moving the top `index` cards under the rest, returning a new array. (#38)
- Engine: `recycle(discard, random, keep = 1)` shuffles a discard pile into a new stock, keeping the top `keep` cards as the discard pile. Crazy Eights uses it when the stock runs out. (#35)
- example-crazy-eights-web: a "Sort hand" toggle orders your hand by suit then rank with `sortCards()`; it changes only the display, so plays still reach the engine by their real index.
- example-crazy-eights-web: when a draw finds the stock empty, the live region now says the discard pile was shuffled into a new draw pile, for your draws and the opponent's.

### Fixed

- react: `Hand` options are now named with their visible face text first ("Q♥, Queen of hearts"), satisfying WCAG 2.5.3 Label in Name. Exports `cardFaceText`. (#29)
- example-crazy-eights-web: the end of a game is now announced through the live region ("Game over. You win!"), and a deadlocked game with tied winners reads as a draw instead of an opponent win. (#27)
- Engine: `playRandomGame()` now accepts games that define `playerView` (it was missing the view type parameter `createGame` has), and the returned game keeps its typed `view()`.

## [0.0.3] - 2026-12-18

### Added
- `@couchpotatoes/react`: `useAnnouncer` and `LiveRegion`, a polite live region that speaks queued game messages one at a time ([#27](https://github.com/eigenone/couchpotatoes-oss/issues/27)).
- `chooseCrazyEightsMove` in the Crazy Eights example: a bot that keeps its 8s back, favours its longest suit and calls the suit it holds most of. It reads only its own view. The browser demo's bots now use it instead of picking at random. (#55)
- `@couchpotatoes/react`: `Deck` (a draw button with the card count in its accessible name) and `Pile` (top card, count and a `droppable` styling hook), neither of which exposes hidden cards ([#27](https://github.com/eigenone/couchpotatoes-oss/issues/27)).
- `@couchpotatoes/react`: `Card` flips when its visible side changes (a scale in the default stylesheet, a short fade under `prefers-reduced-motion`) ([#27](https://github.com/eigenone/couchpotatoes-oss/issues/27)).
- `@couchpotatoes/react`: `Hand` animates cards to their new positions when the layout changes (FLIP via the Web Animations API; new cards ease in, and everything fades instead of moving under `prefers-reduced-motion`) ([#27](https://github.com/eigenone/couchpotatoes-oss/issues/27)).
- `@couchpotatoes/react`: a played card now travels from the `Hand` to the `Pile`, and a drawn card from the `Deck` to the `Hand` (fading in place under `prefers-reduced-motion`; opponents' moves are not animated) ([#27](https://github.com/eigenone/couchpotatoes-oss/issues/27)).
- `@couchpotatoes/react`: a test plays a full Crazy Eights game with the keyboard only, through `Hand`, `Deck`, `Pile`, a suit chooser for 8s and the announcer, and checks that an illegal card is rejected with a spoken reason ([#27](https://github.com/eigenone/couchpotatoes-oss/issues/27)).
- `@couchpotatoes/react`: the default card palette gains a dark variant (`prefers-color-scheme: dark` or `data-theme="dark"`), and axe-core tests run against the components and a Crazy Eights table in both themes, with the palettes checked for WCAG AA contrast ([#27](https://github.com/eigenone/couchpotatoes-oss/issues/27)).
- `@couchpotatoes/example-crazy-eights-web`: a private demo package that plays Crazy Eights against a bot in the browser with `Hand`, `Deck`, `Pile` and `LiveRegion`, bundled with vite ([#27](https://github.com/eigenone/couchpotatoes-oss/issues/27)).
- Release workflow: a `release: vX.Y.Z` commit on main now creates the tag and GitHub pre-release automatically, with notes taken from this changelog.

## [0.0.2] - 2026-12-11

### Added
- Security policy, changelog, pull request template and Dependabot config.
- `chooseCrazyEightsMove` in the Crazy Eights example: a bot that keeps its 8s back, favours its longest suit and calls the suit it holds most of. It reads only its own view. The browser demo's bots now use it instead of picking at random. (#55)
- Glossary of game engine terms in `docs/glossary.md` ([#10](https://github.com/eigenone/couchpotatoes-oss/issues/10)).
- Light/dark theme toggle in the website nav; the choice is remembered in `localStorage` and the system preference is still the default ([#8](https://github.com/eigenone/couchpotatoes-oss/issues/8)).
- Engine randomness: pinned-sequence tests so saved seeds replay identically across releases, a shuffle unbiasedness test, edge-case tests, and a Randomness section in the engine README ([#3](https://github.com/eigenone/couchpotatoes-oss/issues/3)).
- Engine: `game.validate()` dry-runs a move, and games can define `candidates` so `game.legalMoves()` lists every legal move for the current player ([#4](https://github.com/eigenone/couchpotatoes-oss/issues/4)).
- `@couchpotatoes/example-crazy-eights`: a complete public-domain card game (state, turns, seeded shuffles, move validation, `legalMoves()`, replay) with a rules write-up and a bot demo (`npm run play`), meant as a starter template ([#7](https://github.com/eigenone/couchpotatoes-oss/issues/7)).
- Engine: `playRandomGame()` plays a seeded random game to the end using `legalMoves()`, for fuzzing rules and checking that games terminate ([#20](https://github.com/eigenone/couchpotatoes-oss/issues/20)).
- Engine: `invalid(reason, code?)` lets a move attach a stable machine-readable `code`, which `move()` and `validate()` pass through; the engine reports `'unknown-move'` and `'game-over'` for its own rejections ([#4](https://github.com/eigenone/couchpotatoes-oss/issues/4)).
- Engine: optional `playerView(state, player)` in `defineGame` and `game.view(player)` return a per-player view (filtered state plus current player, turn, log and result). The seed is never included while a game is in progress and is revealed once it is over, so seed + log replays the finished game ([#24](https://github.com/eigenone/couchpotatoes-oss/issues/24)).
- Crazy Eights defines `playerView`: each seat sees its own hand, while opponents' hands and the draw pile are reduced to counts ([#24](https://github.com/eigenone/couchpotatoes-oss/issues/24)).
- Engine: moves can call `endTurn()` to end the current turn early, and `turn.movesPerTurn` accepts `Infinity` for open-ended turns that a move ends itself ([#25](https://github.com/eigenone/couchpotatoes-oss/issues/25)).
- Engine: `turn.order` accepts a function `(state, { currentPlayer, numPlayers, turn }) => seat` for dynamic turn orders such as skips and reversals ([#25](https://github.com/eigenone/couchpotatoes-oss/issues/25)).
- Crazy Eights uses `endTurn()`: a player who draws a playable card keeps the turn and may play it; `play` and `pass` end the turn ([#25](https://github.com/eigenone/couchpotatoes-oss/issues/25)).
- Engine: optional `phases` in `defineGame` with per-phase `moves` (others rejected with code `'wrong-phase'`), `turn` overrides, `endIf` and `next`; `game.phase` and `game.view(player).phase` expose the current phase ([#25](https://github.com/eigenone/couchpotatoes-oss/issues/25)).
- New package `@couchpotatoes/ui-core`: framework-free hand focus and selection state (roving tabindex) and a keyboard-to-intent model (arrows, Home/End, Enter/Space, Escape; RTL aware) for card UIs ([#26](https://github.com/eigenone/couchpotatoes-oss/issues/26)).
- `@couchpotatoes/ui-core`: `layoutHand()` computes card positions, rotation and z-order for straight or fanned hands, overlapping evenly on narrow widths ([#26](https://github.com/eigenone/couchpotatoes-oss/issues/26)).
- `@couchpotatoes/ui-core`: an announcement queue (`createAnnouncer`, `announce`, `nextAnnouncement`) for polite live-region messages, with trimming, de-duplication and a bounded queue ([#26](https://github.com/eigenone/couchpotatoes-oss/issues/26)).
- `@couchpotatoes/ui-core`: drag intent helpers (`pressCard`, `moveDrag`, `releaseDrag`, `targetAt`) turn pointer movement and drop-target rectangles into a `PlayIntent`, and `playIntentFromEvent` gives the keyboard path the identical intent ([#26](https://github.com/eigenone/couchpotatoes-oss/issues/26)).
- New package `@couchpotatoes/react` (early): an accessible `Card` component with a plain default face, `renderFace`/`renderBack` overrides, CSS custom property theming, and face-down cards that never expose their identity ([#27](https://github.com/eigenone/couchpotatoes-oss/issues/27)).
- `@couchpotatoes/react`: `Hand` renders a keyboard-navigable hand (one tab stop, roving focus, single or multi selection, straight or fanned layout, RTL aware) as an accessible listbox, with `onPlay`/`onCancel` callbacks driven by `@couchpotatoes/ui-core` ([#27](https://github.com/eigenone/couchpotatoes-oss/issues/27)).

### Changed
- Website and README now reflect what has shipped: the code sample uses the real engine API (`standardDeck`, `numPlayers`), the roadmap moves the engine core to done and UX components to now, the FAQ explains how to try it today, and the "how we build" note describes small CI-tested commits.

### Fixed
- `createRandom(seed, state)` now throws a `RangeError` when the restore `state` is not an integer in `[0, 2^32 - 1]` instead of silently producing a degenerate sequence ([#19](https://github.com/eigenone/couchpotatoes-oss/issues/19)).
- `createRandom` now throws a `RangeError` for numeric seeds that are not integers in `[0, 2^32 - 1]` instead of silently aliasing another seed ([#18](https://github.com/eigenone/couchpotatoes-oss/issues/18)).
- Website accessibility: small accent text and code comments now meet WCAG AA contrast in both themes, the nav and footer links are labelled `nav` landmarks, the code sample is keyboard-scrollable, FAQ links are underlined, and the nav no longer overflows at 320px ([#9](https://github.com/eigenone/couchpotatoes-oss/issues/9)).
- Website: the interactive game table's playing-card faces no longer add text that contradicts its accessible name (axe `label-content-name-mismatch`); the home page now scans clean in axe-core in both themes ([#9](https://github.com/eigenone/couchpotatoes-oss/issues/9)).
- Website: the 404 page's button now uses dark ink on the accent colour in dark mode (5.9:1 instead of 3.1:1), matching the home page ([#23](https://github.com/eigenone/couchpotatoes-oss/issues/23)).
## [0.0.1] - 2026-11-15

### Added
- `@couchpotatoes/engine` skeleton: seeded randomness (`createRandom`), game definitions (`defineGame`, `createGame`), turn order, move validation with `invalid()`, move log and deterministic `replay()` ([#12](https://github.com/eigenone/couchpotatoes-oss/pull/12)).
- `chooseCrazyEightsMove` in the Crazy Eights example: a bot that keeps its 8s back, favours its longest suit and calls the suit it holds most of. It reads only its own view. The browser demo's bots now use it instead of picking at random. (#55)
- npm workspaces monorepo with TypeScript, Vitest and CI on Node 22 and 24.
- Project website at https://couchpotatoes.eigen1.com.
- Contributing guide, Code of Conduct and issue templates.

[Unreleased]: https://github.com/eigenone/couchpotatoes-oss/compare/v0.0.7...HEAD
[0.0.7]: https://github.com/eigenone/couchpotatoes-oss/compare/v0.0.6...v0.0.7
[0.0.6]: https://github.com/eigenone/couchpotatoes-oss/compare/v0.0.5...v0.0.6
[0.0.5]: https://github.com/eigenone/couchpotatoes-oss/compare/v0.0.4...v0.0.5
[0.0.4]: https://github.com/eigenone/couchpotatoes-oss/compare/v0.0.3...v0.0.4
[0.0.3]: https://github.com/eigenone/couchpotatoes-oss/compare/v0.0.2...v0.0.3
[0.0.2]: https://github.com/eigenone/couchpotatoes-oss/compare/v0.0.1...v0.0.2
[0.0.1]: https://github.com/eigenone/couchpotatoes-oss/releases/tag/v0.0.1
