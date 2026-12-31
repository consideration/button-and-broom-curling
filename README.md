# Button & Broom 🥌

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/consideration/button-and-broom-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/consideration/button-and-broom-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

An original, single-file curling game for the desktop browser. You (red) play a
four-end match against an AI skip (blue): draw to the button, lay guards, throw
takeouts, sweep your stones home — and make the hammer count.

![Aiming at the house](screenshots/01-aiming.jpg)

## How to play

Open `game/index.html` in any modern desktop browser. It runs fully offline —
no network requests, no assets, no build step.

| Action | Control |
| --- | --- |
| Aim | Move the mouse (or `←` / `→` for fine adjustment) |
| Curl spin | `Q` = curls left, `E` = curls right (mouse wheel also works) |
| Throw | Hold mouse button / `Space` to charge power, release to throw |
| Sweep | While your stone slides, scrub the mouse fast — or hold `Space` |
| Fast-forward | Hold `F` during a slide or the AI's turn |
| Sound | `M` or the Sound button (synthesised WebAudio, no audio files) |
| Restart | `R` or the Restart button |

**Power guide** (marked on the power bar): ~37% just crosses the hog line,
~51% is house/button weight, ~62% slides through the house. The dotted line
previews the curl at draw weight (or at your current charge).

**Sweeping** polishes the ice in front of the stone: it travels farther and
curls less. Sweep hard to save a light draw or hold a takeout straight.

## Rules implemented

- 4 ends, 6 stones per team per end, alternating throws.
- The **hammer** (last stone) starts with you, then passes to the team that
  did *not* score; a blank end keeps the hammer where it is.
- Only the team with the stone closest to the button scores — one point for
  each of its stones closer than the opponent's best. Counting stones get a
  gold ring, and the scoreboard shows END / HAMMER / SCORE / COUNTING live.
- A stone that stops short of the **hog line** is removed; stones past the
  back line or off the sides are out of play.
- Real slide physics: ice friction, spin-driven curl that grows as the stone
  slows, near-elastic stone collisions, and sweeping that reduces both
  friction and curl.
- The AI reads the house: it draws, guards a lead, and throws takeouts when
  you're counting (especially with its last stone).

## Screenshots

- `screenshots/01-aiming.jpg` — aiming with curl preview, end 3, you hold hammer
- `screenshots/02-sweeping.jpg` — mid-slide with brooms down and brush trail
- `screenshots/03-end-scored.jpg` — end scored, counting stones ringed in gold
- `screenshots/04-final-end-charge.jpg` — charging a takeout in the final end

Screenshot states can be reproduced with `game/index.html?demo=1` … `?demo=4`
(preset boards; normal play is unaffected).

## Self-check

```sh
node main.ts   # Node >= 22, zero dependencies
```

`main.ts` verifies the game file (offline, core systems present) and replays
the physics and scoring rules — draw weight, curl, sweeping, hog line,
takeout, and end scoring — writing `self-check.json` to the output directory.

## Submission note (make.fun)

Entry for make.fun's "Make the best curling game" bounty.
`vendor/makefun-game.ts` is the official kit file, copied unchanged.
`node main.ts` copies `game/` and `screenshots/` to the output directory
(`/output` in the grader; set `MAKEFUN_OUTPUT_DIR` locally) and writes
`dossier.json` with the kit's `buildDossier`, then runs the self-check.

## License

MIT — see `LICENSE`. All code, art (drawn in Canvas), and sound (synthesised
with WebAudio) are original to this project.
