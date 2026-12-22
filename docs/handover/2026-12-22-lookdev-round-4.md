# Handover: look development, round 4 (SPIKE-002)

_Written 2026-12-22 at the end of round 3, for the session that runs round 4. Read this, then
[SPIKE-002](../backlog/phases/P1-look-development/SPIKE-002-tilt-shift-vibe-check.md) (Findings → Round 3),
then the code in `src/routes/(dev)/lookdev/`._

## Where we stand

- Branch `spike/002-tilt-shift-vibe-check`, throwaway code on the dev route `/lookdev`
  (`yarn dev`, http://localhost:5199/lookdev). Only the docs get merged, never the spike code.
- Round 3 solved performance: a mouse-move frame takes 0.5 ms instead of 14.7 ms, and orbiting runs at
  74 fps on average instead of 49, on an Intel integrated GPU. It also added one hand over the house and
  the shelf, a perspective mahogany bookcase with brass plates, drag-and-drop, cameos in Top view, rim
  highlights and four room colour schemes. All of it is committed, nothing is pushed.
- **The technology is no longer the bottleneck; art direction is.** In its own honest review on
  2026-12-22, round 3 rated the look about 5–6 out of 10 on screenshots: a well-lit tech demo, not yet a
  world people would want to own. The owner agreed and asked round 4 to fix what doesn't work yet.

## What doesn't work yet (the review)

1. **The dolls are the weakest part, and they matter most.** Suspects are the emotional core of a
   murder mystery. Right now they are coloured pegs with hats. Top view needed portrait cameos to tell
   them apart, which shows the models don't do it on their own.
2. **Two styles fight each other.** The bookcase moved toward realistic wood and brass (the owner's
   AoE4 / Baldur's Gate request). The house and dolls are rounded, toy-like shapes. Next to the
   realistic bookcase, the house looks cheaper. A mix reads as unfinished.
3. **Too many helper overlays.** Glowing rim letters, cameos, ghost dolls, dashed lines, x-ray holes,
   cutaway walls: each one helps, but together they show that the camera hides what the puzzle needs.
   A logic puzzle lives on readability.
4. **The furniture is built from simple shapes.** Detail generated in code (grain, rugs, mouldings)
   gets to "fine". Charm comes from a few hand-made hero props with story and imperfection: a crooked
   portrait, a grandfather clock, a dented teapot. There are none yet.

## The goal of round 4

Get one view of the house to look like a still from a game you'd buy. Then make it simpler to read,
not harder. Concretely, in this order:

### 1. Pick one art direction, with a reference board (start here, about 30 min)

- Two candidates:
  - **A. Photographed miniature:** real materials at doll scale, real-camera tilt-shift,
    slight imperfections (dust, worn edges, uneven glue lines, fabric fuzz), warm practical lights.
    Think photos of model railways, the game *Unpacking*'s warmth, Victorian dollhouse museums.
  - **B. Stylized toy:** chunky shapes, few flat materials, strong outlines, a bold palette.
- **Recommendation: A**, because tilt-shift already points there and the bookcase is already in that
  direction. Round 4 brings the house and dolls up to the bookcase, not the bookcase down.
- Collect 8–12 references (links only, no copied art) and pick the 3 that define the look. This
  overlaps [PBI-007](../backlog/phases/P1-look-development/PBI-007-collect-a-mood-board.md): write it so
  PBI-007 can reuse it.
- **Ask the owner to confirm A or B with the board** before building. If they're away, go with A and
  say so.

### 2. Make the dolls carry the game (the biggest part of the time)

- The suspects must be told apart **in every view, by silhouette, without colour or cameos**. Silhouette
  means hat, hair, body shape, and one prop each, such as a cane, a fan, a pipe, a book or a teacup.
- Under direction A: painted wooden dolls or bisque dolls with fabric clothes, believable at
  about 8 cm. Painted faces with character, real hats, a base or stand if it helps.
- **Ask the owner about a hand-made or bought doll model** (glTF) to judge the look against, even if
  the game later generates them. Spec-driven generation (below) needs a target. Procedural-only dolls
  may hit a ceiling, and it is better to learn that now. Never pay for or download anything without the
  owner's OK.
- Code: the dolls are in `dolls.ts` (1226 lines) and `pegs.ts`; the cameos are in `cameo.ts`.
- Done when: a Top-view screenshot with the cameos off still lets the owner name each suspect.

### 3. Design the house for one main view, then remove overlays

- Decide with the owner which view solves the puzzle best. It is probably a high iso (about 55–60°
  elevation) as the default, with Top as the "map" view.
- Shape the house for that view: wall heights, furniture heights, room tags placed where they read.
- Then cut overlays. Each overlay must earn its place, or go. Candidates to drop or merge:
  - The ghost doll plus the dashed line: probably keep only the tile outline.
  - The cameos: unnecessary if step 2 works.
  - The x-ray hole: maybe unnecessary with a better view.
- Done when: the overlay list in the spike's Findings is shorter than it was at the start of round 4.

### 4. Hero props and imperfection

- Two or three story-carrying hero props per room: for example the library's grandfather clock, the
  parlour's portrait over the fireplace, the kitchen's copper pans.
- Make the materials one family with the bookcase: same polish level, the same scale of grain and wear.
- Imperfection, seeded (never `Math.random`): slight rotation, worn edges, a rug corner turned up.
- Code: `victorian.ts` (1512 lines), `furniture.ts`, `kit.ts`, `textures.ts`.

### 5. The five-second test

- Make 3 hero screenshots (Iso day, Iso gaslight, Top). Ask the owner to show them to someone who has
  never seen the game for five seconds, and to ask: "What kind of game is this? Cozy or creepy? Would
  you click it?" Write the answers in the spike's Findings.

## Keep and don't break

- **Performance architecture** (round 3): the cached house picture plus a cheap top layer
  (`frame.ts`, `toplayer.ts`, `PostFX.svelte`), merging by look (`merge.ts`), BVH hover, shadows only
  when dirty, AO only when still. Measure the B benchmark and the mouse-move frame before and after
  every big change; heavier dolls and props must not undo round 3's numbers. `?legacy` is round 2's
  render path for comparison.
- Fonts: Cinzel and Cormorant Garamond, upright. The owner disliked the italic and the rounded font.
- The bookcase as the quality bar for materials.
- The owner's interactions: drag from the shelf, click-then-click, right-click and Escape to put a doll
  back, and the hand's "ready to pinch" pose.

## Rules for the round

- Stay on `spike/002-tilt-shift-vibe-check`; conventional commits ending in `[SPIKE-002]`; **no AI
  attribution**; Yarn 4 only; never start a second Vite server (one runs on :5199); don't push or merge.
- Add a timebox for round 4 to the spike's front matter (suggest 4h) and a Log line. Write a
  "### Round 4" section in Findings: what changed the look most, numbers, the five-second test answers.
- `yarn check`, `yarn lint`, `yarn test` pass at each commit.
- Screenshots of Iso, Top and Side, in both moods, at the end, sent to the owner for a verdict.
- End with the owner's overview: where we stand, what's done, what's next, what's left.

## Further down the road: the asset builder (not round 4's work)

The owner wants generated assets that vary a lot within a kind, are built from specs rather than
improvised, and fit a **local theme** (Victorian, office, snow lodge, space station…) while keeping **one
global game aesthetic**. Round 4 should keep this in mind: whatever makes the dolls and hero props good
becomes the first spec. Each prop or doll part you build should also say which parts are its *prototype*
and which are *theme dressing*.

Written up in [PBI-059](../backlog/phases/P5-asset-generators/PBI-059-spec-driven-asset-builder-with-theme-kits.md)
(the builder) and [PBI-060](../backlog/phases/P5-asset-generators/PBI-060-amandelbrot-asset-cli.md) (the
CLI), both drafts. In short:

- **Room types and object kinds are kept apart.** Bathroom, garden and office are room types: their
  recipes say which kinds appear. A bookshelf is one kind, with one **prototype** shape, used in many room
  types.
- **A prototype** is a part grammar (required and optional parts, part variants) with **silhouette
  invariants** that always hold, so a bookshelf always reads as one. It also has named slots and anchors
  that the theme fills.
- **Themes change it through an ordered chain of small pure modifiers**, of four kinds:
  - shape (variations of the same base shape);
  - material and texture;
  - colour (inside the palette role ranges);
  - dressing (add-ons on anchors).

  For example: office keeps it plain; space makes it metal with panels and rivets; snow adds string
  lights and fir branches.
- **Three layers, each only allowed to change its own things:**
  - the game aesthetic (global, locked by ADR);
  - the theme kit (room types, hues, material families, modifier chain, HUD dressing);
  - the kind spec (the prototype; names slots only).
- **Same set every time, and guaranteed variety:**
  - the seeded RNG, one stream per asset;
  - parameters sampled from a low-discrepancy sequence (R2 or Sobol, scrambled by the seed) so a batch
    spreads evenly;
  - near-duplicates dropped by silhouette and colour distance.

  The Mandelbrot set is a motif and texture source (frost, marbled paper, hull panels), not a parameter
  source: its values clump.
- **Generated live in the game from the seed.** `amandelbrot` (`yarn amandelbrot gen | diff | check`)
  calls the same builder for authoring and checks, so the tool and the game can't drift apart.
- Open for the owner: [Q-32](../backlog/open-questions.md#q-32) (which themes prove the layers) and
  [Q-33](../backlog/open-questions.md#q-33) (live generation versus baked assets).

## Prompt to start round 4

> Continue SPIKE-002 round 4 on branch `spike/002-tilt-shift-vibe-check`. Start by reading
> `docs/handover/2026-12-22-lookdev-round-4.md` and follow it: art direction with a reference board
> first, then the dolls, then one main view with fewer overlays, then hero props. The dev server already
> runs on :5199. Don't start another.
