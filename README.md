# 月光菜园 · Moonlight Garden

[![Moonlight Garden](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200) [![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/lwl2023160440-sudo/moonlight-garden/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200) [![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/lwl2023160440-sudo/moonlight-garden/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

A 2D canvas gardening game for the make.fun best-gardening-game bounty.
Plant by moonlight, water your crops, harvest them before the snails and
aphids eat them — and watch the seasons turn.

## How to play

- **Click soil** to plant the selected seed (costs 1 seed).
- **Click a growing crop** to water it and push it to the next stage:
  seed → sprout → growing → mature.
- **Click a mature crop** to harvest it for points. Harvesting in a row
  builds a combo multiplier up to x4.
- **Keys 1 / 2 / 3** pick carrot (50 pts, fast), pumpkin (120 pts, slow)
  or sunflower (80 pts, loves summer).
- **Space** waters the crop nearest the gardener.
- **Click a pest** (snail or aphid) to shoo it away (+25). If it reaches
  a crop it eats the crop and costs 1 of your 3 lives.
- **Falling seeds** drift down from the sky: click one for +2 seeds of
  that kind, or let it land for +1.
- Seasons cycle spring → summer → autumn → winter, 30 seconds each.
  Summer grows fastest, winter slowest; the calendar at the top right
  shows the season, the day and the progress bar.
- **P** pauses, **M** mutes, **R** restarts after game over.

## Run it locally

```sh
node serve.ts
# open http://localhost:8080
```

Screenshot mode renders a fixed frame with no play needed:

- `?shot=start&seed=1` — title screen
- `?shot=play&seed=1` — mid-game, score 1250, 2 lives
- `?shot=end&seed=1` — game over, final score 2480

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Files

- `game/index.html` — 1280×720 canvas page
- `game/src/config.js` — constants: crops, seasons, scores, layout
- `game/src/random.js` — seeded RNG (mulberry32)
- `game/src/world.js` — garden state and rules
- `game/src/input.js` — keyboard + mouse input
- `game/src/audio.js` — WebAudio synth effects, no audio files
- `game/src/render.js` — all drawing
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — state machine and frame loop
