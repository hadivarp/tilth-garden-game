# Phase A — Intelligence report

Competition: `best-gardening-game-20261201-2200` — "Make the best gardening game".
Report written 2026-12-02 ~07:15 UTC. All quoted blocks are verbatim from the kit
(`competition.yaml` / `RULES.txt`) or the public API. Everything under **Hypothesis** is mine.

## 1. Hard facts

| Item | Value | Source |
|---|---|---|
| Entries close | `2026-12-02T22:00:00.000Z` | `/requirements` → `deadlines.entries_close` |
| Entry fee | `null` — **no payment required** | `/requirements` → `entry_fee` |
| Quota | 10 entries/UTC day, **20 total**, 40 hard cap/account | `/requirements` → `quota`, `competition.yaml` |
| Blind judging rounds | `04:00`, `10:00`, `16:00`, `22:00` UTC (4 rounds, last = final) | `/requirements` → `blind_rounds` |
| Which entry counts | **Only your latest** (or one you pin with `makefun final <id>`) | `blind_rounds.note` |
| Prize | $100 total: $20/$11/$7/$5/$3, $2 × 9, $1 × 36 | `competition.yaml` |
| Field size at 07:00 UTC | **5,447 submissions**, 286 in the last hour | `/submissions` pagination |
| Handed-over sessions | `handed_over_places: "none"` — recorded sessions required for prize money | `/requirements` |

No payment is required at any point. Nothing to approve.

## 2. The judging criteria, verbatim

> Rank by these criteria, the most important first.
> 1. A complete gardening game, shown in screenshots of the game itself: beds with crops at several
>    stages of growth, a watering can in hand, a seed and harvest inventory, and the season's calendar
>    on screen. An entry that is not a playable game loses to one that is.
> 2. Fun and depth: crops that pay off on different schedules, water and soil that carry between days,
>    and a real choice between what to plant now and what the season rewards.
> 3. Feel and polish: planting, watering and harvesting that answer at once, a day that ends cleanly,
>    and growth you can see happening between screenshots.
> 4. Look and originality: a garden with its own palette, plants recognisable at every stage, and a
>    tidy interface that leaves the beds as the hero. An entry copying an existing commercial game's
>    names, characters, art, music or levels loses to an original one.
> 5. Structure: the outline shows the game's own source split into files with one clear job each,
>    named for what they do.
>
> The first criterion on which the two entries differ decides, unless a later one differs by much more.

Pairwise, both slot orders, margin 1–5 scaled to 0.6–1.0 per call. **No ties allowed.**

### Gates derived from criterion 1 — every one must be literally visible on the cover
1. Beds with crops at **several stages of growth** (not one stage repeated).
2. A **watering can in hand** — the held tool must be visibly the can.
3. A **seed inventory** *and* a **harvest inventory** (two distinct lists, both with counts).
4. The **season's calendar** on screen.

### Additional targets the criteria name explicitly
- Crit 2: "crops that pay off on **different schedules**", "**water and soil** that carry between days",
  "a real choice between what to plant now and what the season rewards".
  → *soil* is named. A soil mechanic is worth more than another weather mechanic.
- Crit 3: "growth you can **see happening between screenshots**" → the shot set should show the same
  garden advancing, not four unrelated scenes.
- Crit 4: "plants **recognisable at every stage**", "a tidy interface that **leaves the beds as the hero**".

## 3. Correction to the briefing: what the judge actually sees

The briefing said the judge sees a contact sheet plus "a short outline of the source (file paths,
sizes, first declarations)". That is **right**, and worth restating precisely, because the dossier
itself is much larger than the judge view:

- `dossier.json` holds **160 KiB of full source text**.
- The **judge view** (`dossier-view/v1`) is capped at **1,536 input tokens per entry**:
  one JPEG contact sheet — cover fitted inside **768×480**, the others in a row beneath, never
  enlarged — then "each source file's path and size with its first declarations … The sheet takes
  most of the 1,536 tokens, so the outline is short, a few dozen lines".

So: **the screenshots are ~90% of the signal.** File and function *names* are nearly all the code
signal. Beautiful internals are invisible; a file named `soil.js` exporting `tilthAfterPlanting()` is not.

Two consequences I am designing to:
- Draw on a fixed **1536×960** board and **store the screenshots at 1280×800**. Any text smaller
  than ~15px on the board is illegible to the judge once the cover reaches its 768×480 cell.
- Name every file and exported function for the thing it does, for criterion 5.

> **Correction, made after this report was first written.** My first plan here was to *store* the
> screenshots at 1536×960, so the cover would downsample exactly 2:1 into the 768×480 cell. That is
> invalid. The gate's own rule, verbatim from `competition.yaml`, is that each screenshot is
> *"at most 256 KiB, a whole PNG or JPEG, its long side at most 1280 and its short side at least
> 480 pixels"* — and `screenshots` is one of the four rows that decide the Valid column, so a
> 1536-wide cover scores **Valid = 0, is never shown to the judge, and takes no reward**.
>
> The fix keeps the supersampling and drops the stored size: the page is rendered at 2560×1600
> (viewport 1280×800 at device-scale 2) and downsampled to **1280×800**, the largest legal size and
> the same 1.6 shape as the board, so the cover still fills the 768×480 cell with no letterboxing.
> `tools/shoot.mjs` now measures every file it writes — long side, short side, bytes, count, page
> errors — and exits non-zero on anything the scorer would reject, so the rule is enforced by the
> tool rather than by my memory of it.
>
> Caught by a parallel agent session reading the neighbouring racing bounty's rules, and confirmed
> against this competition's own bundle before acting on it.

## 4. The field: 121 covers sampled across all 5,447 entries, 9 densest reviewed

**Facts — what nearly every dense cover does:**
- Top bar: title · `Day N / 28` · season · weather · coins · goal progress.
- Centre: a 4×2 or 4×3 grid of small brown rounded-rect beds on a light green ground.
- Right rail: cream panel with seed shop, harvest basket, tool list.
- Bottom: a control legend.
- Names: *Sunpatch Ledger*, *Sunpatch Valley*, *Sunnybrook Hollow*, *Sunny Acres*, *Fernwick Seasons*,
  *Thistledown Allotment*, *Bramblewick Garden*, *Strawberry Station*, *Coyote Canyon Garden*.
  Cozy-English-village naming is so common that two different entries both chose "Sunpatch".
- Several already advertise content inventories in the title
  ("4 Seasons, 12 Crops, 8 Orders"; "10 crops across 4 seasons, 7 tools, market, quests & weather").

**The shared weakness (fact, measurable from the covers):** the crop art is drawn at roughly 20–40 px
per plant. After the cover is fitted into 768×480 that is **10–20 px**. At that size the growth
stages are indistinguishable blobs. So criterion 1's "crops at several stages of growth" and
criterion 4's "plants recognisable at every stage" are, in practice, **unmet by the leaders** — they
are asserted in text labels but not shown in the art.

**Hypothesis (mine, not established):** the dense-HUD layout is now the baseline, so matching it
earns a draw, and draws are near-losses under a margin-weighted pairwise system. The open ground is
*legibility at judge scale* and *palette*. Every one of the nine densest covers is light green and
cream; none is dark.

## 5. Design response

**TILTH** — a botanical-ledger garden on a dark ground, with the beds drawn large.

- **Signature rule, one sentence:** *Every bed remembers its last crop — rotate the plant family or
  the soil goes tired and the yield collapses.*
  This is the mechanic criterion 2 asks for by name ("soil that carries between days"), and it makes
  the obvious move (replant your best earner) the wrong one.
- **Legibility as the differentiator:** 6 beds, not 12, each ~300 px wide, each plant drawn ~200 px
  tall — 100 px at judge scale, 5–10× the field. Five stage silhouettes that differ in shape, not
  just size, plus a stage name and pips on every bed.
- **Palette:** ink-charcoal ground, warm parchment cards, botanical ink-greens, one amber accent.
  Distinct from every sampled rival.
- **Not copied from any commercial game:** no character, no town, no named villagers, no "Valley".

Screens planned: cover (mid-run garden, five stages visible, can in hand, a threat live, a dilemma
with numbers) → market with prices and profit → a night threat with its counter in use → season
result with score and the reason a crop failed.

## 6. Schedule

Four blind rounds judge the field, at 04:00, 10:00, 16:00 and 22:00 UTC; the last is the final, at
the deadline. Each round judges one entry per account — the latest received by its cutoff — so
submitting before each round is free information and costs nothing but a slot in a generous quota.

| Time (UTC) | Planned | What happened |
|---|---|---|
| 07:15 | Repo created, Phase A filed | as planned |
| 09:30 | first submission, before the 10:00 round | **07:59** — submitted earlier than planned |
| 10:00 | round 2 result | **190 of 5,501**, score 653573 |
| 16:00 | improved entry in before round 3 | — |
| 21:00 | feature freeze; screenshots and submission only | — |
| 22:00 | the final | — |

**Round 2 read.** 190th of 5,501 is the top 3.5% and inside the 200-seat cut for the final heat, but
only by ten places, and the cut is redrawn on the latest judged round. The scores either side are
within 0.2% of mine (185th scored 654948 against my 653573), so this is a near-tie band where the
judge is splitting hairs — exactly where a decisive difference on the first criterion is worth more
than any amount of polish further down the list. The entry has to climb, not hold.
