# roguelike-deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/yuyun56/roguelike-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/yuyun56/roguelike-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Emberfall Deck** is an original roguelike deckbuilder that plays offline in a desktop browser from static files — no libraries, no network, no build step. Climb eight floors of branching rooms (battles, elites, rests, shops), draft one of three cards after every victory, steal relics from elites, and face the Emberfall Warden at the top. Every enemy telegraphs its intent, so each turn is a plan: block the big hit, Weak the rest, spend your 3 Energy well.

## How to play

- **Mouse** — click a glowing room on the map; in battle click a card, then click its target enemy. **End Turn** hands the fight to the enemies.
- **Keys** — `1`–`9` play the card in that hand slot, `Enter` ends the turn, `D` views your deck, `Esc` closes it.
- **Your hand** — draw 5 cards a turn (draw pile and discard pile flank the hand), spend 3 Energy; Block absorbs damage and fades next turn.
- **Intents** — the banner over each foe says exactly what it will do: attack for N (× hits), block, power up, or curse you with Weak. Weak cuts damage dealt by 25%, Vulnerable raises damage taken by 50%, Strength adds to every hit.
- **The road** — elites pay relics, rests heal 30% or forge a weak card out of your deck, the Ash Pedlar sells cards and relics for gold. Death ends the run; killing the Warden wins it.
- Add `?seed=N` to the URL for a reproducible run.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

Or open `game/index.html` through any static file server. The hand-in program is `main.ts` (Node 22): it copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.

## Layout

- `game/index.html` — the page; everything it loads lives under `game/`
- `game/src/cards.js` — the 18-card pool, starter deck and 6 relics
- `game/src/enemies.js` — 10 enemy kinds and their telegraphed intents
- `game/src/map.js` — the branching 8-floor road of rooms
- `game/src/combat.js` — the pure turn engine (draw, energy, damage, statuses)
- `game/src/render.js` — DOM rendering: cards, fighters, energy orb, map
- `game/src/main.js` — run state machine, rooms, shop/rest/reward, input
- `screenshots/` — real renders of the game (`?shot=combat|map|reward|boss`)

MIT licensed — see `LICENSE`.
