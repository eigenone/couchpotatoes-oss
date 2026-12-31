# CouchPotatoes 🥔

**An open source engine, UX toolkit and framework for building digital board games and card games.**

[![CI](https://github.com/eigenone/couchpotatoes-oss/actions/workflows/ci.yml/badge.svg)](https://github.com/eigenone/couchpotatoes-oss/actions/workflows/ci.yml) [![Release](https://img.shields.io/github/v/release/eigenone/couchpotatoes-oss?include_prereleases)](https://github.com/eigenone/couchpotatoes-oss/releases) [![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

🌐 **Website:** https://couchpotatoes.eigen1.com

CouchPotatoes is an open source project that gives back to the community of gamers and developers who want to bring new board game and card game ideas to life. We provide the underlying game engine, user experience components and frameworks so you can spend your time on what makes your game unique, not on rebuilding turn order, card decks and lobby screens from scratch.

## Why CouchPotatoes?

Building a digital tabletop game usually means solving the same problems over and over: managing game state, enforcing rules, handling turns, shuffling and dealing, syncing players, and building a UI that feels good to play. CouchPotatoes takes care of that groundwork so you can go from idea to playable prototype quickly.

## What we provide

- **Game engine**: core primitives for game state, turns and phases, rules validation, randomness (dice, shuffles), and player actions.
- **UX components**: reusable, accessible building blocks for boards, cards, hands, decks, tokens, score tracking, lobbies and game flow.
- **Frameworks**: opinionated patterns and tooling for structuring a game, testing rules, and supporting local and online multiplayer.
- **Examples and templates**: starter projects you can fork to try a new idea.

## Who it's for

- **Game designers** who want to prototype and playtest digital versions of their designs.
- **Developers** who want to build board and card games without reinventing the infrastructure.
- **Players and hobbyists** who want to tinker, mod and contribute to games they love.

## How we develop

CouchPotatoes is developed in the open:

- **Public roadmap and discussions**: planning, design proposals and feature requests happen in GitHub Issues and Discussions.
- **Community-driven**: anyone can propose ideas, report bugs, or contribute code, art, docs and examples.
- **Small, tested changes**: work lands in small commits, each built and tested in CI on every push, and tied to a public issue. Outside contributions come in through pull requests.
- **Modular by design**: the engine, UX components and frameworks are kept loosely coupled so you can adopt only the pieces you need.
- **Original games only**: our examples and templates showcase original designs and public-domain classics, and we respect the intellectual property of existing games.

## Packages

| Package | Description | Status |
|---|---|---|
| [`@couchpotatoes/engine`](packages/engine) | Game state, turns, moves, validation and seeded randomness | Early skeleton |
| [`@couchpotatoes/ui-core`](packages/ui-core) | Framework-free UI logic: hand focus and selection, keyboard model | Early |
| [`@couchpotatoes/react`](packages/react) | Accessible React cards: `Card`, `Hand`, `Deck`, `Pile` and a live-region announcer | Early |
| [`@couchpotatoes/example-crazy-eights`](packages/example-crazy-eights) | Crazy Eights (public domain): a complete example game | Example |
| [`@couchpotatoes/template-card-game`](packages/template-card-game) | High Card, the smallest complete game plus a React table: copy the folder to start your own | Template |

## Project status

🚧 CouchPotatoes is in its early stages. The architecture and first components are being shaped now, which makes this a great time to get involved and influence the direction of the project.

👉 See the **[Roadmap](https://github.com/eigenone/couchpotatoes-oss/discussions/11)** and the open **[RFCs](https://github.com/eigenone/couchpotatoes-oss/issues?q=is%3Aopen+label%3Adesign)**. Looking for a place to start? Try a **[good first issue](https://github.com/eigenone/couchpotatoes-oss/issues?q=is%3Aopen+label%3A%22good+first+issue%22)**.

## Contributing

We welcome contributions of all kinds:

1. Browse open [issues](https://github.com/eigenone/couchpotatoes-oss/issues) or start a [discussion](https://github.com/eigenone/couchpotatoes-oss/discussions).
2. Fork the repository and create a branch for your change.
3. Open a pull request describing what you changed and why.

Not a coder? Game design feedback, playtesting, documentation, and artwork are just as valuable.

New to the vocabulary? Start with the [glossary](docs/glossary.md).

## Community

Have an idea for a game or a feature? Open an issue or start a discussion. We'd love to hear what you're building.

## Website

The project site lives in this repo as a static page (`index.html`, no build step) and is served at https://couchpotatoes.eigen1.com.

## License

CouchPotatoes is released under the [MIT License](LICENSE).
