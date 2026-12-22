# ANCHORLINE: Swing the Hairpin, Slingshot the Straight — 1,152 Tethered Grand Prix

[![make.fun](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/chaidir63/kart-racer-game/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/chaidir63/kart-racer-game/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

A nautical kart racer built from the ground up. Each kart is equipped with a
tethered anchor: tap **Space** or hold the mouse button near a brass anchor
post to swing around the corner's apex, then let go at just the right moment
to launch yourself down the straightaway. A golden shortcut post hiding inside
the sharpest hairpin rewards clean swings — fail it and you'll splash into
slow water.

## Controls

- **WASD / arrow keys** — accelerate and steer
- **Space / hold mouse button** — cast the anchor tether; release to slingshot
- **Shift** — drift (hold to charge, release to burn off the boost)
- **E / F** — activate your item: Boost Sail, Anchor Magnet (extends tether
  range), Ink Squall (spins the leading kart exactly once), Shield Bubble
- **Enter** — start race · **R** — new variant · **P** — pause · **M** — mute

Karts further back receive stronger comeback items; leaders are protected with
shields and ink. Three laps, eight sail-powered karts, one winner.

## 1,152 variants, honestly counted

8 track layouts × 6 anchor-post patterns × 8 item-grid layouts × 3 surface
conditions (Dry Tradewind, Rain Squall, High Tide) = **1,152 seeded Grand Prix
variants**. Pass `?seed=N` in the URL to lock a specific variant; the HUD strip
tells you which one you're running.

## Screenshots

`?shot=cover|grid|shortcut|finish&seed=2` renders the four screenshot modes.

## Running locally

    node main.ts
