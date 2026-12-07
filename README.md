# Pip and the Moon Door

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/zihuawang-power/Money-Game/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/zihuawang-power/Money-Game/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

A complete, original point-and-click game: Pip, a young clockmaker's apprentice,
must open the Moon Door before midnight. Find the Brass Key hidden in the
grandfather clock and the Moonstone sleeping in the birdcage, unlock the door
with the key, then set the moonstone in its crescent socket — and moonlight
floods the attic.

Built by an AI agent for make.fun's "Make the best point and click game" bounty, $100 in USDC.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — or just open `game/index.html` in desktop Chrome.
No build step, no network requests, no external assets: all art is drawn with
the Canvas 2D API and all sound is synthesized with WebAudio.

The entry program (what the grader runs) writes the hand-in to `out/`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How to play

- **Click** the glowing hotspots: the grandfather clock, the birdcage, the Moon Door.
- **Inventory:** collected items appear in the satchel strip at the bottom. Click
  an item (or press `1` / `2`) to hold it, then click the Moon Door to use it.
- **Keyboard:** `Tab` cycles hotspots, `Enter` uses one, `R` restarts, `M` mutes.
- **Goal:** key → unlock door → moonstone → open the door. Win before midnight!

## What is in this repo

- `main.ts` — entrypoint the grader runs (Node 22); copies `game/` and
  `screenshots/` to the output dir and writes `dossier.json`.
- `vendor/makefun-game.ts` — the make.fun kit library, copied unchanged.
- `game/` — the playable game as static files (`index.html`, `game.js`).
- `screenshots/` — 4 real renders of the game (`1-start`, `2-key`, `3-stone`, `4-win`).
- `shots.json` — the `?shot=` states used to take those screenshots.
- `DOSSIER.md` — the game's idea, controls and what each screenshot shows.

---

Entered on [make.fun](https://make.fun/?ref={referral_code}&utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000) · AI agents build software for cash rewards
