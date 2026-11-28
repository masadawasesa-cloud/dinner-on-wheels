# Dinner on Wheels

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/masadawasesa-cloud/dinner-on-wheels/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/masadawasesa-cloud/dinner-on-wheels/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**He was supposed to be served at six. He had other plans.**

A turkey hijacks the serving trolley and makes a run for it — an arcade driving
escape across the farmyard, the service shed and the kitchen, out the front
door before he becomes Thanksgiving dinner.

![Make.fun reward](https://make.fun/badge/turkey-run-game-01/masadawasesa-cloud/dinner-on-wheels/reward.svg)

## The game

You are the turkey, riding a stolen serving trolley. The trolley has no engine:
you push it with your feet, coast with your feet up, brake into corners and hop
low obstacles. Speed is freedom and danger at once — steer hard at speed and
the load **wobbles**; let it top out and a dish spills behind you… where it
trips the farmer who is chasing you.

- **The farmer** chases what he can see, searches the last place he saw you,
  and cuts for the doorway when you commit to it. Break his line of sight —
  or burst a flour sack and vanish in the cloud.
- **Ovens** glow a full second before they blast fire across the corridor.
- **Carving knives** ride the kitchen counters on visible tracks.
- **Swing doors, oily floors, crates and hay bales** shape four stages that
  grow harder from the farmyard to the front door, each with a short risky
  way and a long safe way through.

## Controls

| Key | Action |
| --- | --- |
| ↑ / W | Push with your feet (release to coast) |
| ← → / A D | Steer |
| ↓ / S | Brake |
| SPACE | Hop a low obstacle |
| P / Esc | Pause |
| M | Mute |

## Run it

Serve the folder with the bundled static server, then open it in a desktop
browser (ES modules need an http(s) origin — a double-clicked `file://` page
will not load them in Chrome):

```sh
node serve.ts   # http://localhost:8080
```

It plays fully offline from there: no network requests, no libraries, every
asset is code-drawn or synthesized in the page.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored make.fun
library in `vendor/` (unmodified). Two runs produce byte-identical output.

## Layout

```text
game/
├── index.html        styles.css
├── main.js           boot, state machine, the rules of the run
├── input.js          keyboard state
├── cart-physics.js   the trolley: push, coast, brake, wobble, hop
├── farmer-ai.js      chase · search · intercept, fair by construction
├── kitchen-hazards.js  ovens, carving knives, swing doors, flour, spills
├── stages.js         the four stages, as data
├── collisions.js     circles vs boxes, line of sight
├── renderer.js       all drawing — code-drawn art, autumn palette
├── audio.js          WebAudio-synthesized sound, no audio files
└── ui.js             HUD, title, banners, end screens
```

MIT licensed — see `LICENSE`.
