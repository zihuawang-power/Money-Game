# Dossier — Pip and the Moon Door

## Idea
A cozy one-scene point-and-click adventure. Pip, a young clockmaker's
apprentice, has one night a year to open the Moon Door in his attic — and
tonight is that night. The player explores a hand-painted attic (every pixel
drawn in code with the Canvas 2D API: wood, brass, moonlight, a sleepy owl),
talks to the scene through Pip's dialogue lines, and solves a two-item puzzle.

## The puzzle (about 2 minutes)
1. **Grandfather clock** — click it: the stopped clock hides a glinting
   **Brass Key**. Pip takes it; it lands in the satchel.
2. **Birdcage** — click it: the **Moonstone** hums inside the cage, next to a
   sleepy owl. Pip takes it.
3. **Moon Door** — locked. Select the Brass Key in the satchel (click it, or
   press `1`) and click the door: the key turns. Then select the Moonstone
   (click it, or press `2`) and click the door's crescent socket: the stone
   slots in, the door swings open, moonlight floods the attic. Win screen,
   with a Play again button.

Wrong order is handled with dialogue, never a dead end: using the stone before
unlocking, or clicking the door with nothing selected, gets a hint line.

## Controls
- Mouse: click hotspots (they pulse gold and show their name on hover) and
  inventory items.
- Keyboard: `Tab` cycles the three hotspots, `Enter` uses the focused one,
  `1` / `2` select the key / moonstone, `R` restarts, `M` mutes.
- Sound: synthesized chimes (pickup, unlock, win arpeggio) via WebAudio —
  no audio files, no network.

## Screenshots (all real renders of the game's own code, via `?shot=`)
- `1-start.jpg` — the attic at the start: Pip, the clock, the birdcage, the
  locked Moon Door, empty satchel, opening dialogue.
- `2-key.jpg` — after taking the Brass Key: key in the satchel, selected,
  dialogue about the key.
- `3-stone.jpg` — both items collected, door unlocked with the key, moonstone
  selected and ready for the socket.
- `4-win.jpg` — the Moon Door open, moonlight and stars, win message.

## Tech
- `game/index.html` + `game/game.js`: plain static files, no libraries, no
  build step, no network requests. Canvas 2D art, WebAudio synth.
- `main.ts`: copies `game/` and `screenshots/` to the output directory and
  writes `dossier.json` with the kit's `vendor/makefun-game.ts`.
- Screenshots are deterministic: `?shot=start|key|stone|win` sets the game
  state and freezes the animation clock, so each capture is reproducible.
