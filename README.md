# Kickoff Cup

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/OhhRayy/soccer-game-20261208/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/OhhRayy/soccer-game-20261208/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

An original five-a-side soccer game for the [make.fun best soccer game bounty](https://make.fun/c/best-soccer-game-20261207-1600). You are the Harbor Gulls, playing the Ember Foxes under the lights: pass, press, sprint and shoot your way through a quick match or a three-round cup.

## Play

Serve `game/` with any static server and open `game/index.html` in a desktop browser — no network, no build step:

```sh
node serve.ts   # http://localhost:8080
```

- **Move:** WASD / arrow keys · **Sprint:** Shift (drains stamina) · **Pass:** Space or click · **Shoot:** X or right-click · **Mute:** M · **Restart:** R · **Menu:** Esc
- The player nearest the ball is yours (white ring); stamina shows under them.
- A match lasts 120 real seconds shown as 90 minutes, and always ends at full-time with a result screen. In Cup mode, win the quarter-final, semi-final and final to lift the trophy.

## Files

- `game/index.html` + `game/src/` — the game: `config.js` (teams, rules), `match.js` (state machine, clock, cup), `players.js` (movement, stamina, AI), `ball.js` (physics, rising shots), `pitch.js` (stadium and crowd), `render.js` (HUD, menus, full-time), `audio.js` (synthesised WebAudio sounds), `input.js`, `main.js` (loop).
- `screenshots/` — four real renders of the game: kick-off, an attack, a goal, full-time.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `vendor/makefun-game.ts` — the kit's library, unchanged.

## License

MIT — see [LICENSE](LICENSE).
