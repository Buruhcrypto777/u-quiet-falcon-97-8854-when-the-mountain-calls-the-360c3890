# When the Mountain Calls — an ASCII Roguelike

[![make.fun](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/r/1dmvtzwc)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Buruhcrypto777/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/rank.svg)](https://make.fun/r/1dmvtzwc)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Buruhcrypto777/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/reward.svg)](https://make.fun/r/1dmvtzwc)

An original ASCII roguelike for the desktop browser. One adventurer (`@`),
one seeded mountain pass of nine connected regions, one quest per seed —
and a pass that changes on the way back down.

## The game

Every seed builds the same pass, the same quest and the same encounters.
The pass is nine regions in a 3×3 grid, joined by trails: Gate Meadow,
Pinewood Shelf, Carved Stones, Icefall Bridge, Thorn Hollow, Old Shrine,
Fog Hollow, High Crags and Summit Reliquary. You move with the arrow keys
or WASD — one keypress, one turn.

Each seed sets **exactly one quest**:

- **Recover the Ember Relic** — it sleeps in the Summit Reliquary (region 9).
- **Break the Stone Curse** — shatter the Cursed Idol in Fog Hollow (region 7).
- **Drive out the Beast** — the Grey Beast dens in the High Crags (region 8).

A carved stone in region 3 always tells the **true clue**: the real region
of your objective. (A rumour stone elsewhere is plausible, wrong, and says
so.) Finish the quest and the pass changes behind you — rockfalls block old
trails, new creatures move in, fog closes from 9 cells to 6 — and you must
walk back to the shrine at the Gate to finish the run. Death ends the run,
and the run reports its outcome: quest, turns, regions visited, gear found,
whether the clue was found and whether the pass changed.

## Gear gates danger

Gear found in the pass opens the way and shapes every decision:

- **Crampons** (region 1) — cross the ice bridge.
- **Storm Lantern** (region 3) — enter the shadowed hollow.
- **Thornbrand** (region 5) — cut thorn walls; also the only way to shatter the idol.
- **Warding Charm** (region 6) — walk the cursed fog.
- **Pitch Torch** (region 4) — ridge wolves will not stand against flame.
- **Tin Bell** (region 2) — its ring scatters stone crows.

## Ordinary encounters are real choices

Bump into a ridge wolf, a stone crow or a frost mite and the game stops
and asks. **Fight** (win clean or take a wound, and noise may draw another
creature closer), **Lure** (spend a ration, it wanders off), **Sneak**
(slip past — or be ambushed), or **Use Gear** (torch, bell or blade, if you
carry the right one). The same choice plays differently against different
creatures and with different gear in your pack.

## Play it

```sh
node serve.ts        # then open http://localhost:8080
```

`?seed=N` fixes the pass. No network, no dependencies, no build step —
`game/index.html` and its ES modules only.

## Source layout

| File | Job |
| --- | --- |
| `game/src/rng.js` | Seeded RNG (mulberry32) |
| `game/src/config.js` | Tuning numbers, colours, region names |
| `game/src/worldgen.js` | Seeded pass: nine connected regions, trails, hazards |
| `game/src/quest.js` | The three quests, the true clue, the rumour |
| `game/src/gear.js` | Gear and what each piece gates |
| `game/src/encounter.js` | Ordinary encounters and their four choices |
| `game/src/game.js` | Turns, movement, the changed pass, the run outcome |
| `game/src/render.js` | Canvas ASCII drawing: map, panels, screens |
| `game/src/input.js` | Keyboard turns |
| `game/src/shots.js` | Staged screenshot scenes (real play, scripted moves) |
| `game/src/main.js` | Boot, loop, `?shot=` scenes |

## Credits

All ASCII art is original, drawn for this game — no borrowed art, music
or names. The credit line is shown in the game itself, on every screen.

## License

MIT — see [LICENSE](LICENSE).
