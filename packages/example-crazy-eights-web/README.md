# @couchpotatoes/example-crazy-eights-web

A playable browser Crazy Eights table: you against one to three bots, built on
[`@couchpotatoes/react`](../react) and the [Crazy Eights example](../example-crazy-eights).
It is the reference for wiring engine state into `Hand`, `Deck`, `Pile` and `LiveRegion`.

**Play it online:** https://couchpotatoes.eigen1.com/play/ (rebuilt from `main` on every push by `.github/workflows/pages.yml`).

```sh
npm install
npm run dev -w @couchpotatoes/example-crazy-eights-web     # http://localhost:5173
npm run build -w @couchpotatoes/example-crazy-eights-web   # static files in dist/
```

Everything is keyboard playable: Tab to the hand, arrows to move, Enter to select and Enter to play;
Tab to the draw pile and press Enter to draw. Playing an 8 asks you to call a suit.
Moves the engine rejects are spoken through the live region with the engine's reason.

The demo bundles the workspace sources directly (see `vite.config.ts`), so it does not need the other packages built first.
It is private and not published to npm.
