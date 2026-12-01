# NEON SALVAGE — Catch the Glow, Dodge the Mines

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/mrsaepudin40/neon-salvage-arcade-game/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/mrsaepudin40/neon-salvage-arcade-game/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

A 2D neon deep-space salvage arcade game, built for the [make.fun best arcade game bounty](https://make.fun/c/best-arcade-game-20261201-2000). Pure canvas, no engine, no network — one drone, one salvage yard, and waves that never let up.

## The loop

- **Catch** the glowing salvage orbs drifting through the yard — cyan orbs are worth 10, gold orbs 25.
- **Dodge** the red spiked mines. One touch costs a life, and wipes your combo.
- **Chain** catches without a hit to raise the combo multiplier, up to ×5. A catch refreshes the combo clock; let it run out and the streak cools off.
- **Graze** a mine without touching it for CLOSE! +25 — the game pays for nerve.
- **Dash** (Space) through a mine field with a burst of invulnerability, to reach the gold orb guarded in the middle of a cluster.
- **Waves** escalate readably: streams, then arcs, then mine clusters, cross-fire, and mine walls with a single gap. Clear the quota of salvage to bank the wave bonus and face the next wave.
- **Three lives.** At zero, the game over screen shows your final score, your best, and the wave you reached. Press R — the restart is instant, and every death is named on screen ("MINE HIT — WAVE 3").

## Controls

| Key | Action |
| --- | --- |
| Arrows / WASD | Move the drone |
| Space | Dash (brief invulnerability, cooldown) |
| P | Pause |
| R | Instant restart |
| Click | Start from the title screen |

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Static files only — `game/index.html` opens in any desktop browser. Screenshots in `screenshots/` are real renders of the game itself (`?shot=play|start|danger|end` stages each scene).

## License

MIT — see [LICENSE](LICENSE).
