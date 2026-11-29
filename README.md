# Tumbleworks: The Gravity Foundry

[![make.fun](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/akhmadfitriyanramadhan23-wq/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/akhmadfitriyanramadhan23-wq/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)

An original physics sandbox game for the make.fun bounty
**best-physics-sandbox-game-20261129-0300** ($100, deadline Mon 2026-11-30 10:00 WIB).
Vanilla JavaScript + Canvas 2D, a home-made verlet physics engine, WebAudio synth
sound, no network requests, no external assets.

## The game

You are the new engineer of the Gravity Foundry. Foreman Bramm hands you
scrap and a yard full of trouble: build contraptions from beams, wheels,
balloons, pistons, ropes, bombs, magnets, anchors and iron balls, then run
the machine and watch it hold — or gloriously collapse.

- **5 challenge yards + Free Sandbox:** Chasm Crossing (get the Brass Cog
  across), Tower of Bells (build 3 bells high, survive the quake gust),
  Catapult Trial (fling the cargo crate over the wall), Balloon Lift (raise
  the iron chest to the sky hook), Demolition Day (topple the Old Mill).
- **Scrap economy:** every part costs scrap (beam 10, wheel 25, balloon 30,
  piston 40, bomb 50, magnet 35, rope 5, anchor free). Win a yard to earn its
  reward minus what you spent; cheap, clever builds earn 3 stars.
- **Interacting systems:** materials with different strength and mass
  (pine, iron, glass, rubber) — joints creak, flash red and snap under load;
  wind gusts and gravity-flip zones; chain reactions (bombs ring bells for
  +15 scrap); magnets pull iron; pistons pump on a timer.
- **Controls:** mouse drag to lay beams/ropes/pistons, click to place parts,
  right-click deletes, keys 1–9 pick a part, M cycles material, R rotates,
  Space play/pause, U undo, X clear, G shows gravity zones, H help.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored make.fun library.

## Layout

- `game/index.html` — the page, canvas 1280×720
- `game/src/physics.js` — verlet engine, constraints, collisions, wind, zones
- `game/src/parts.js` — part catalogue, materials, costs, part builders
- `game/src/yards.js` — the five challenge yards, objectives, win checks
- `game/src/render.js` — canvas drawing: yard, parts, particles, side HUD
- `game/src/input.js` — mouse, keyboard and side-panel input
- `game/src/audio.js` — WebAudio synth sound effects
- `game/src/staging.js` — deterministic `?shot=` scenes for the screenshots
- `game/src/main.js` — game state, loop, yard switching, win handling
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — four renders of the game in mid-action
