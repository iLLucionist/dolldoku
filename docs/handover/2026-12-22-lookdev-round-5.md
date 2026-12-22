# Handover: look development, round 5 (SPIKE-002)

_Written 2026-12-22 at the end of round 4, for the session that runs round 5. Read this, then
[SPIKE-002](../backlog/phases/P1-look-development/SPIKE-002-tilt-shift-vibe-check.md) (Findings → Round 4,
lighting pass, performance, five themes), then the code in `src/routes/(dev)/lookdev/`._

## Where we stand

- Branch `spike/002-tilt-shift-vibe-check`, throwaway code on the dev route `/lookdev`. The dev server
  already runs on :5199 (http://localhost:5199/lookdev). **Don't start another.** Only the docs get merged,
  never the spike code. Everything is committed (last commit `c9f36cf`), nothing is pushed.
- Round 4 delivered:
  - a mood board ([docs/lookdev/mood-board.md](../lookdev/mood-board.md)); the owner chose direction A,
    the photographed miniature;
  - Wendt & Kühn–style turned wooden dolls (`figures.ts`), one silhouette role each;
  - a 57° main view with the `lower` cutaway and fewer overlays; story props (`story.ts`);
  - a lighting pass (rim light, film grade in `grade.ts`, retuned cozy/gaslight moods);
  - a pixel-budget performance fix and a standard 1920×1080 benchmark (`__benchSync()` in the console);
  - five themes behind one seam (`themes.ts`, `?theme=`): Victorian manor, Christmas lodge (`snow`),
    Christmas garden (`garden`), Aether station (`space`) and Modern office (`office`). Each themes the
    house, the dolls, the room plates, the board rim and letters, and the doll shelf;
  - Christmas-only snowfall and a snow puff where a doll lands (`snowfx.ts`);
  - a theme bar (themes, Day/Night, ❄ Snow) and a themed, readable Tweakpane.
- SPIKE-002 is in `review`. The owner reviewed round 4 and raised the points below.

## What the owner wants fixed (round 5)

### 1. The low-resolution render while moving must go

The owner hates the blurry picture while orbiting: "a very poor fix for performance". Keep full
sharpness at all times and find the frame time elsewhere.

What we know (SPIKE-002, "Performance, measured properly"):
- The frame is bound by **shaded pixels**: nine lights with shadows on every pixel. Geometry and
  material features (clearcoat, sheen) hardly matter. Half resolution took the scene from 13.5 ms to
  5.5 ms.
- At 1920×1080, full res: scene 10–12 ms, N8AO about 5, SMAA about 1.7, bloom about 1.2, tilt about 1.
- The knobs are `vibe.res.budget` (2.1 Mpx) and `vibe.res.moving` (0.6) in `vibe.svelte.ts`, applied by
  `houseSize()` / `resizePost()` in `PostFX.svelte`. Setting `moving` to 1 removes the blur today.

Ideas to try, measured with `__benchSync({ w: 1920, h: 1080 })` (rAF numbers lie in the browser pane):
- **The house is static, so bake its lighting.** Lightmaps (e.g. three's progressive lightmapper) or
  baked vertex light for the lamps, so only the key light is computed live. This attacks the real cost.
- **Shadow maps once:** `shadowMap.autoUpdate = false`, update only when lights or the house change.
- **Fewer live shadow casters:** only the key casts shadows; lamps without shadows or with baked ones.
- **Light culling per room:** lamps with a tight `distance` and decay, or one lamp per visible room.
- **Cheaper post while moving, not lower resolution:** N8AO at half res with depth-aware upsampling,
  or AO from the cached still frame; skip SMAA while moving (the tilt-shift blur hides it).
- Keep the DPR cap from the budget (150 % displays rendered 2.25× the pixels); that part was right.

Done when: orbiting at full sharpness at 1920×1080 runs at 60 fps or more on the owner's machine in
every theme, with no visible drop in fidelity.

### 2. The doll shelf is broken

The owner can no longer put dolls on the shelf or take them off, and the hand cursor no longer moves
correctly towards and onto the shelf.

Suspects, in order:
- `e08248d` (the ornaments agent) rewrote `shelf.ts` (−288/+ lines) and added `ui-shelf.ts`. Check that
  the slot `hit` meshes, `backHit`, `headNdc`/`feetNdc` and the shelf's camera still match the new
  geometry, and that the slot positions moved with the new cabinet.
- `db22af3` (pixel budget): the top layer and the house picture now have different sizes. Check that
  shelf picking and `toNdc` use the canvas/CSS size, not the house buffer size.

Bisect with `git checkout <commit> -- src/routes/(dev)/lookdev/` if unclear (restore HEAD after).
Test it by hand in **every** theme: pick from the shelf, drop on a cell, put back via shelf, right-click
and Escape; hand rises and turns over the shelf.

### 3. Christmas lodge: the board letters and numbers are invisible

The column letters and row numbers can't be seen in the lodge. Likely the lodge's rim colours
(`ui-themes.ts`, `ui-rim.ts`, `labels.ts`) have no contrast against the snow field, or the snow field,
snow caps or exterior pieces cover the rim. Check all themes for the same problem; letters must read in
Top and Iso, by day and by night.

### 4. The Aether station isn't futuristic

It reads as a Victorian study with brass, not as a space station. The owner wants a **Wolfenstein II–style
retro-futurist / steampunk space station**: still Victorian craftsmanship, but clearly a station in
space: a **control deck**, consoles with dials, switch banks and blinking lights like old mainframes,
viewports onto stars, riveted hull panels, pipes and cable runs, airlock doors. Rework it, don't tweak it.
Files: `theme-space*.ts`.

### 5. Ambient animations per theme

Snow proved that motion sells a theme. Every theme gets one or a few small animations of its own.
The owner's ideas, to work out and extend in this session:

| Theme | Owner's ideas |
|---|---|
| Victorian manor | a burning fireplace (flicker light, flames, embers) |
| Christmas lodge | tree lights that slowly animate and glow; something on the stove: stew or glühwein steaming |
| Christmas garden | a duck swimming in the pond |
| Aether station | consoles and mainframe lights that blink and run; stars in the viewports, Victorian-steampunk style |
| Modern office | "modern steampunk"; a printer that occasionally prints |

Come up with more ideas first, show them to the owner, then build. Constraints:
- **Performance:** the house is a cached picture. Animations must live in the cheap top layer (like
  `snowfx.ts`: GPU-animated, `occludeByHouse`) or be emissive-only changes that don't force the full
  house to re-render every frame. Measure with `__benchSync({ still: true })` before and after.
- Deterministic: no `Math.random`; seed from the rng.
- A toggle in the theme bar, like ❄ Snow; a theme declares its animations in `LookTheme.effects`.
- Respect `prefers-reduced-motion`.

## The aesthetic question: did we account for room variety?

The owner asked whether there is a general aesthetic, within it an aesthetic per theme, and within that
variation per room type, so a generated board can have different kinds of rooms and areas with
different props. Answer (to confirm with the owner):

**Mostly yes, on paper:**
- **Game aesthetic → theme kit → kind spec** is the three-layer split in
  [PBI-059](../backlog/phases/P5-asset-generators/PBI-059-spec-driven-asset-builder-with-theme-kits.md):
  the game owns `STYLE`, the light rig, post and palette role ranges; a theme owns its room types,
  recipes, hues, materials, modifier chain and HUD dressing; a kind owns its prototype and invariants.
- **Room types per theme with recipes** are in [plan.md §4.1–4.2 and §5.6](../plan.md) and
  PBI-029/030/031: the theme lists room types, layout assigns them by size, furnish fills each from its
  recipe.
- **Variation inside each kind** is in PBI-059: seeded low-discrepancy sampling, measured variety, no
  near-duplicates.

**Not yet covered** (propose these as `draft` PBIs; don't change scope silently):
- **Room styles inside a room type.** Two offices in one theme should differ (warehouse open plan vs
  70s break room vs meeting room). Today a room type has one recipe; it needs style variants (floor,
  wall, lighting, signature props) chosen per room from the seed.
- **Outdoor areas as room types** (the garden's grove, glasshouse, pond, lawn): low walls, hedges,
  ground instead of floor. The spike has a seam for it (`Exterior`, low walls); the plan doesn't.
- **Ambient animations as part of a theme kit** (point 5): no PBI owns them; P7 only has the reveal.
- **Signature props per room type** ("hero props") that make a room readable at a glance.

Write the variety requirement down where the asset generator gets refined (PBI-059, PBI-029, PBI-036),
so it isn't lost even though the vibe check doesn't need it.

## Known open items from round 4

- Aether velvet goes greyish by day (moot if the station is reworked).
- The office shelf's back is very bright.
- Garden hedges read low and plain in the main view.
- First frames stall when the browser pane is in the background; nudge with `window.__draw(0.016)`.
- Seam gaps the theme agents hit: window glass takes no map, no per-wall paint, lamps can't be spots or
  per mood, no per-room fill, paper can't be metallic, no exterior door, no theme reset hook, outside
  pieces go in `furniture`.
- The five-second test is still open.

## How to work

- Read CLAUDE.md, the tracker and SPIKE-002 first. Add a Log line to SPIKE-002 each session and extend
  its timebox in the front matter and the tracker.
- Priority: the regressions (2, 3) first, then performance (1), then the Aether rework (4), then
  animations (5), then write up the aesthetic answer and the draft PBIs. Independent pieces run in
  parallel. The animation ideas go to the owner before anything is built.
- **Orchestrate, don't do it all yourself (owner's instruction).** Start by making one plan for
  everything above, carved into manageable pieces with clear file ownership. Spread those pieces over
  **parallel sub-agents**: for example one each for the shelf, the board letters, performance and the
  Aether rework, and one per theme for animations. Two agents never touch the same files; shared seams
  (`themes.ts`, `house.ts`, `Cast.svelte`, `PostFX.svelte`) have one owner at a time.
  - You keep the orchestration: the plan, the order, the dependencies, reviewing and committing.
  - Pass messages **proactively** in both directions. Brief each agent fully. Forward what one agent
    learns to the others it affects, such as a seam change, a new perf rule or a shared helper. Answer
    their questions quickly, and check in on progress without waiting to be asked.
  - Check each result in the browser and with `__benchSync` before committing. Agents make mistakes,
    such as an unscaled glow disc or an empty `add()`.
- Yarn 4 only. `yarn check`, `yarn lint` and `yarn test` pass at every commit. Conventional commits
  ending in `[SPIKE-002]`, no AI attribution, no push or merge.
- Benchmarks at 1920×1080 with `__benchSync`. Screenshots to `docs/lookdev/round-5/`.
- After each commit point: a short status overview (where we stand, done, next, left).
