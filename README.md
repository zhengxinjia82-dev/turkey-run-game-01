# GOBBLE & HIDE — Tom's Great Turkey Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/zhengxinjia82-dev/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/zhengxinjia82-dev/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Thanksgiving is coming. Bram is coming faster. Tom the turkey has three rooms
between him and the back door — the farmyard at dusk, the dark barn, and the
kitchen where the oven breathes fire and the carving knife swings — and one
pardon to win.

## The game

A top-down stealth dash, not a runner: **hide in the hay, dash between cover,
grab corn, and reach the green EXIT.**

- **Hide-and-dash is the verb.** Hay bales are hideouts: slip inside and
  Farmer Bram walks on by. His sight cone sweeps the farm; when it catches Tom
  the alert meter climbs, and at 100% he gives chase. Break line of sight and
  he searches your last-seen spot, then goes back to his patrol.
- **Three stages, each harder.** The farmyard (one farmer, wide sight cone),
  the barn (dark, the dog patrols too and Bram walks faster), the kitchen
  (the oven breathes expanding heat rings and the carving knife swings from
  the ceiling, on top of the fastest farmer).
- **A complete game.** Title screen, a run in play with a full HUD (stage and
  objective, score, best, lives, corn, alert meter, farmer state, next
  danger), and end screens for caught or pardoned, with restart. Three lives,
  corn for points, stage-clear and pardon bonuses, and a best score that
  persists between visits.
- **Feel.** Dash with a cooldown and motion streaks, a gobble when corn is
  grabbed, an alarm sting when spotted, a thud when caught, a jingle on
  stage clear and a fanfare on the pardon — all synthesised WebAudio, no
  audio files. Controls answer at once: WASD / arrows or click-to-move,
  SHIFT / SPACE to dash, M to mute.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 (or open game/index.html directly).

## How to play

- **Move:** WASD / arrow keys, or click where Tom should run.
- **Dash:** SHIFT or SPACE (short burst, 1.1 s cooldown).
- **Hide:** walk into a hay bale — Tom vanishes inside it. Move slowly inside,
  slip out when the alert cools.
- **Goal:** reach the green EXIT on the right of each stage. Corn is worth
  10 points; clearing a stage is worth 200; the pardon pays 500 plus 100
  per life left.
- **Lose a life** when Bram or the dog touches Tom, when an oven ring
  catches him, or when the swinging knife clips him. Three lives, then
  Thanksgiving dinner is served — and Tom is the main course.

## Files

- `game/` — the playable game as static files: `index.html` plus ES modules
  under `src/` (`config`, `random`, `world`, `render`, `audio`, `input`,
  `hud`, `shots`, `main`), one clear job each, no library and no network.
- `main.ts` — the Node 22 entrypoint that hands the game in (copies `game/`
  and `screenshots/` to `/output` and writes `dossier.json`).
- `screenshots/` — four real renders of the game's own code: title,
  farmyard run, kitchen run, pardoned.
- `shots.json` — the four screenshot scenes (`?shot=start|play|kitchen|end`).
- `vendor/makefun-game.ts` — the kit's library, unchanged.
