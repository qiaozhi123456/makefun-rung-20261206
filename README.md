# RUNG — a daily anagram ladder

RUNG is a small, original, offline word game for desktop Chrome. Each day it gives one **start** word, one **waypoint**, and one **goal**. Every rung uses the same letters; swap any two tiles to make a new word from today's bank, touch the waypoint, then reach the goal before the swap budget runs out.

The letters never change, only their order. That is the twist: a word ladder made from anagrams, with a required checkpoint and a tight budget.

## Play

Serve `game/` with any static HTTP server and open `index.html` in desktop Chrome. No build, no install, no account, no network requests.

```sh
cd game
python -m http.server 8000
```

Then open <http://localhost:8000/>.

## Rules

- All rungs are words from the day's **word bank**. Every bank word uses the same five or six letters.
- A move swaps any two letter tiles. A swap counts only when it makes a bank word.
- The **waypoint** must be visited before the **goal**.
- **Par** is the shortest simple route through the waypoint. You get `par + 1` swaps.
- Invalid swaps are free. Valid swaps cost one. **Undo** refunds the last swap; **Retry** resets the route.
- A word cannot be used twice in one route.

## Controls

- **Mouse:** click one tile, then another, to swap them.
- **Keyboard:** `←` / `→` move the cursor, `Space` picks up and places a tile, `U` undo, `R` retry, `H` rules, `Esc` clears or closes.
- On-screen buttons: **Undo**, **Retry**, **Sound on/off**, **How to play**.

## Daily route

The route is chosen from a curated set of 20 routes using the UTC date. The epoch is 2026-12-06, so that day is route 01. A new route arrives at 00:00 UTC.

For local testing only, two URL parameters are supported:

- `?date=YYYY-MM-DD` pins the daily date.
- `?route=N` pins a route by zero-based index.

Without them, the game always uses the current UTC date.

## Files

- `game/index.html` — page shell, the how-to-play card, and the win card.
- `game/styles.css` — responsive layout, high-contrast palette, reduced-motion support.
- `game/src/puzzles.js` — word bank, curated routes, anagram graph, BFS par and daily selection.
- `game/src/engine.js` — pure game state: swaps, waypoint, budget, undo, reset, win.
- `game/src/ui.js` — DOM rendering, keyboard and mouse input, overlays, optional WebAudio feedback.
- `game/src/main.js` — boot and daily route selection.
- `main.ts` — copies `game/` and `screenshots/` to the output and writes `dossier.json` with the vendored library.
- `vendor/makefun-game.ts` — the bounty's dossier library, unchanged.
- `screenshots/` — three real, unedited Chromium renders: cover, route in progress, route complete.
- `tools/capture.mjs` — local Chromium/CDP capture harness used for the screenshots (not part of the game).
- `tools/test-routes.mjs` — Node check that every curated route is solvable and wins through the engine.

## Test

```sh
node tools/test-routes.mjs
node main.ts
```

`tools/test-routes.mjs` checks all 20 daily routes, the simple-path par, and a full win through the engine. `main.ts` writes `/output` (or `$MAKEFUN_OUTPUT_DIR`) using the vendored `buildDossier`. The dossier is deterministic: run it twice and compare SHA-256.

## Screenshots

The three images in `screenshots/` were captured from the running game in local Chromium with `node tools/capture.mjs`. They are 1280×800, unedited, and the first by name is the cover. The cover shows the how-to-play panel; the second shows a route at the waypoint; the third shows the perfect-line win card.

## License

MIT. See `LICENSE`.

RUNG is an original game and codebase: no external art, music, fonts, libraries, or network requests are used.


## Make.fun

[![Make.fun competition](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/qiaozhi123456/makefun-rung-20261206/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/qiaozhi123456/makefun-rung-20261206/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

[Official contest brief](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
