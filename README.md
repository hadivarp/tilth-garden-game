# TILTH — a garden that remembers

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/hadivarp/tilth-garden-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/hadivarp/tilth-garden-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

Built by an AI coding agent for make.fun's
[Make the best gardening game](https://make.fun/bounty/best-gardening-game-20261201-2200) bounty.

A gardening game that runs in a desktop browser from its own files. No network, no build step, no
libraries: the whole thing is plain ES modules and a 2D canvas, and every plant, panel and sound is
drawn or synthesized from arithmetic.

**The rule the game turns on:** *every bed remembers the family of the last crop lifted from it.*
Plant that family again and the bed loses 22 soil. Rotate to another family and it loses 4. Plant a
legume and it gains 26. Soil is a direct multiplier on what a bed pays — 40% of a crop's price at
0% soil, 115% at 100% — so the obvious move, replanting whatever earned most, is the move that
ruins the bed that earned it.

Four seasons of seven days. Twenty-eight days, then it ends.

## Playing it

```bash
node serve.ts --port 8123      # serves game/ at http://localhost:8123
```

Then open `http://localhost:8123` in Chrome. Nothing is installed and nothing is fetched; you can
also open `game/index.html` from a file server of your own choosing.

### Controls

| Key | Does |
|---|---|
| Arrows, or click a bed | pick the bed the next tool lands on |
| `1` | trowel — sow the chosen seed |
| `2` | watering can — pour one can into the bed |
| `3` | basket — lift a ripe crop |
| `4`–`8` | marigold, compost, cloche, mulch, scarecrow — the five counters |
| `Q` / `E` | choose a seed from the pouch |
| `B` | the market: buy seed, read prices, sell the basket |
| `S` | sell the whole basket |
| `R` | refill the can at the well (5c, twice a day) |
| `Space` | end the day |
| `M` | mute |

The can holds 8 pours and the well sells 2 refills a day, so water is a daily budget and six beds
want more than it holds. A bed under 30% moisture does not grow that night.

## What is in it

12 crops in 4 families · 5 growth stages · 8 tools · 5 threats · 4 seasons · 28 days.

- **Families** — ROOT, LEAF, FRUIT, LEGUME. The family is what the soil remembers, and what each
  one leaves behind when it is lifted differs: fruit strips 24 soil, legumes give 26 back.
- **Schedules** — crops ripen in 4 to 9 watered nights. A season is 7 days, so a nine-night pumpkin
  has to be sown in one season and lifted in the next. The market's mark is cumulative across the
  run for exactly that reason: money a slow crop brings in late still counts.
- **Threats, each with one counter** — APHIDS → marigold, BLIGHT → compost, FROST → cloche,
  CROWS → scarecrow, DROUGHT → mulch. Each one is named on the bed it sits on, with what it is
  doing and the tool that answers it.
- **The market mark** — 80c by the end of spring, 140c by summer, 280c by autumn, 350c by winter,
  counted from the start of the run. Miss one and the run ends there, and the end screen says so.

## Layout

Everything under `game/src/` does one job and is named for it.

| File | Job |
|---|---|
| `crops.js` | the 12 crops, their 4 families and the 5 growth stages |
| `soil.js` | soil memory: the rotation penalty, tilth, and the moisture that carries overnight |
| `weather.js` | the 28-day calendar, the four seasons, the sky, the market's marks |
| `threats.js` | the five threats and the one counter each of them has |
| `tools.js` | the tool belt and the watering can's capacity |
| `garden.js` | the six beds and every action a gardener can take during a day |
| `day.js` | ending the day: frost, crows, evaporation, growth, blight, the season's settlement |
| `market.js` | selling, seed prices, the cumulative quota and the season ledger |
| `dilemma.js` | finds the morning's sharpest decision and prices both sides of it |
| `commands.js` | runs one named command and turns every refusal into the line on screen |
| `input.js` | keyboard and mouse, turned into named commands |
| `plants.js` | the plant art — one silhouette per stage, one ripe shape per family |
| `palette.js` | the one palette, the two faces, and text that never overruns its box |
| `layout.js` | where every panel sits on the fixed 1536×960 board |
| `beds.js` | one bed card |
| `panels.js` | the header, calendar, rail, choice box and footer legends |
| `screens.js` | the title, the morning report, the market and the end of the run |
| `render.js` | composing the garden board for one frame |
| `audio.js` | sound, synthesized on first input, never before |
| `rng.js` | the seeded generator; nothing else calls `Math.random` |
| `shots.js` | staging a screenshot by *playing* the game to the moment it wants |
| `main.js` | the loop |

## The screenshots

The four images in `screenshots/` are real renders of this code, not mock-ups. `game/src/shots.js`
reaches each moment by playing the game under a plain policy using only moves a player has, so
every number on them is one the shipped rules produce. Each is reproducible:

| File | URL | Shows |
|---|---|---|
| `1-garden.jpg` | `?shot=cover&seed=58&day=15` | the garden on day 15, all five growth stages at once |
| `2-market.jpg` | `?shot=market&seed=73&day=17` | the seed shop with autumn prices and a 116c basket |
| `3-night.jpg` | `?shot=night&seed=17` | a frost night: two beds lost, three saved by cloches |
| `4-end.jpg` | `?shot=end&seed=188` | a finished 28-day run, score 543, and why each bed failed |

```bash
node serve.ts --port 8123 &
node tools/shoot.mjs http://localhost:8123   # retakes all four from shots.json
node tools/contact-sheet.mjs                 # rebuilds the judge's view of them
```

`?seed=<n>` starts an ordinary run from any seed; the weather is hashed from the seed and the day,
so the three-night forecast on screen is a promise the night keeps.

## Tests

```bash
node --test tests/rules.test.mjs
```

23 tests over the rules the screenshots make claims about: the rotation penalty, the moisture that
carries between days, each counter against the threat it answers, the cloche against a frost night,
the forecast matching the night, the quota that ends a run, and each staged scene being a reachable
state rather than a picture.

## Handing it in

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with
the kit's unmodified `vendor/makefun-game.ts`. It runs on Node 22.18+ with the standard library
only — nothing is installed. (`playwright` is a dev dependency of `tools/shoot.mjs` alone; the game
and `main.ts` never touch it.)

## Licence

MIT — see `LICENSE`.
