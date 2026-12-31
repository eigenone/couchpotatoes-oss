# @couchpotatoes/template-card-game

The smallest complete card game on [`@couchpotatoes/engine`](../engine), with a keyboard-playable
React table on [`@couchpotatoes/react`](../react). Copy this folder, rename it, and change the rules.

The game is High Card: everyone holds five cards and plays one per round, the highest rank takes the
round (aces high, a tie scores nothing), and after five rounds the most round wins takes the game.

## Copy, rename, run

```sh
cp -r packages/template-card-game packages/my-game      # 1. copy
# 2. rename: "name" in packages/my-game/package.json, e.g. "@couchpotatoes/my-game"
npm install                                             # 3. link the new workspace
npm test                                                # 4. run everything, your game included
npm run build -w @couchpotatoes/my-game                 #    type-check and emit dist/
```

If you copy it outside this repository, replace the `0.0.x` workspace versions of the two
`@couchpotatoes/*` dependencies in `package.json` with the published ones and add a `tsconfig.json`
without the `references`.

## What to change first

1. `src/high-card.ts`: the whole game. `setup` deals, `moves` holds the rules (return `invalid('reason')`
   to reject a move), `playerView` decides what each seat may see, `candidates` lists the legal moves
   (bots, `playRandomGame` and the table all use it) and `endIf` says when the game is over.
2. `test/high-card.test.ts`: keep the `playRandomGame` termination test. It catches a game that can get stuck.
   `rigged()` shows how to test a round with known hands.
3. `src/table.tsx`: the one-screen table. It only draws `game.view(0)` and sends moves through
   `game.move`, so most rule changes need no edits here except the status text and announcements.
   Add a `Deck` for a draw pile if your game has one.
4. `test/table.test.tsx`: plays through the keyboard the way a player would.

The table is keyboard playable (Tab to the hand, arrows to move, Enter plays) and speaks every round
through a live region. Keep both when you change it. The package is private and not published to npm.
