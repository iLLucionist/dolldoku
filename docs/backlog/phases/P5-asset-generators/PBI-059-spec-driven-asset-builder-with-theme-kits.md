---
id: PBI-059
title: Build assets from prototypes and theme modifiers, over one game aesthetic
phase: P5
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: L                # S | M | L
model: opus-high       # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-014, PBI-058]
plan_ref: "Owner request 2026-12-22 (SPIKE-002 round 3 review); Phase 5 → 5.3 Category registry; 5.4 Materials; 5.6 Themes"
created: 2026-12-22
updated: 2026-12-22
---

# PBI-059 — Build assets from prototypes and theme modifiers, over one game aesthetic

## Why
As the owner, I want furniture, objects and figures generated from written specs. Each kind starts from
one prototype shape and is changed by the theme, with lots of variety inside each kind. That way any
theme (Victorian manor, office, snow lodge, space station…) gets its own local look, while every case
still clearly looks like the same game.

Example: a bookshelf is one prototype. In an office it's straightforward and plain. In space it becomes
metal with panel textures and rivets. In snow it gets string lights and fir branches.

The plan's registry (5.3) and themes (5.6) already have the pieces: `paramSpace`, recipes, hues. This PBI
adds four things:
- a clear split of *who may change what*;
- prototypes plus an ordered chain of modifiers;
- specs as data that can be reviewed before code;
- variety that is measured instead of hoped for.

## Scope
**In:**
- **Room types and object kinds kept apart.**
  - Room types (bathroom, garden, office, library…) are semantic: their recipes say *which* kinds appear
    and how many.
  - An object kind (bookshelf, chair, lamp…) is a prototype that can appear in many room types.
  - A theme says which room types it has and fills their recipes.
- **A prototype per kind:**
  - A base shape built from a part grammar: required parts, optional parts and part variants.
  - **Silhouette invariants** that always hold, such as "tall, open shelves at the front, a footprint of
    one tile" for a bookshelf. These keep it nameable; the IoU check (PBI-042) tests them.
  - Named slots that a theme may fill: material slots, motif slots and dressing anchors.
- **Four kinds of modifier, applied as an ordered chain of small pure functions:**
  - **Shape:** variations of the same base shape, such as stretch, taper, round, number of shelves, leg
    or top variant. Always inside the invariants.
  - **Material and texture:** a material family per slot (wood, brushed metal, painted pine, lacquer,
    wool…), each with its own procedural textures.
  - **Colour:** hues from the theme, always inside the palette role ranges.
  - **Dressing:** add-ons placed on the anchors, such as string lights, fir branches, ivy, rivets, status
    LEDs or books.

  Example chain: `prototype → office (straighten, plain) → space (metal, panels, rivets) → snow (lights,
  branches)`. A theme kit is mostly its modifier chain plus its settings.
- **Three layers**, each allowed to change only its own things:

  | Layer | Owns | Never changes |
  |---|---|---|
  | **Game aesthetic** (global, locked by ADR in PBI-014) | `STYLE`, the light rig, post, palette role ranges, the material families and their rules, readability rules | — |
  | **Theme kit** (local) | room types and recipes, hues inside the role ranges, which material families fill which slots, modifier chain and dressing, motifs, name banks, HUD dressing (shelf, plates, tooltip, fonts; see PBI-036) | `STYLE`, role ranges, the light rig |
  | **Kind spec** (per kind) | the prototype: part grammar, invariants, parameter ranges, slots and anchors | concrete materials, colours and dressing (it only names slots) |

- **Specs as plain data** in a pure system (no Three.js), validated by type and by a schema. A builder in
  `assets` turns them into meshes. That way a spec can be written, reviewed and judged
  ([visual asset testing](../../../conventions/visual-asset-testing.md)) before any code.
- **Reproducible and varied at once:**
  - *Same set every time:* the seeded RNG ([ADR 0003](../../../decisions/0003-seeded-determinism.md)), one
    stream per asset: `fork('assets').fork('<theme>/<kind>#<index>')`. The same seed rebuilds exactly the
    same batch.
  - *Guaranteed variation:* parameters are sampled from a **low-discrepancy sequence** (R2 or Sobol,
    scrambled by the seed), not independently at random. That spreads a batch evenly over the parameter
    space instead of clumping. Near-duplicates are then dropped by silhouette and colour distance.
  - The Mandelbrot set is **not** a parameter source: nearby inputs give correlated, clumped values, which
    means less variety. It *is* a good motif and texture source: frost, marbled paper, hull panels, mixed
    with simplex noise for organic detail.
- **Generated live in the game, from the seed.** Assets are small and every seed should look different,
  so the game runs the same builder at runtime. Nothing is baked into files. The `amandelbrot` CLI
  ([PBI-060](PBI-060-amandelbrot-asset-cli.md)) calls the same code for authoring and checks, so the tool
  and the game can't drift apart. See [Q-33](../../open-questions.md#q-33).
- **A proof:** one kind (the bookshelf) from one prototype in three theme kits (office, manor, plus a snow
  or space proof; see [Q-32](../../open-questions.md#q-32)).

**Out:**
- The individual generators (PBI-038 to PBI-041) beyond the proof kind. They move to this model when
  they're refined.
- The CLI itself (PBI-060).
- Changing `STYLE` or the role ranges (ADR-only).

## Acceptance criteria
- [ ] A theme kit can't override anything owned by the game aesthetic: a type error or a test fails if it
      tries.
- [ ] A kind spec names slots and anchors only, never concrete materials, colours or dressing.
- [ ] Modifiers are pure functions over the spec's data, applied in a fixed order; the same seed and
      chain give byte-identical geometry.
- [ ] One prototype, three theme kits: a contact sheet shows clearly different, clearly same-game
      bookshelves, judged and approved per
      [visual asset testing](../../../conventions/visual-asset-testing.md).
- [ ] A batch of 100 seeds per kind has no near-duplicates under a set threshold and no silhouette
      failures.
- [ ] The parameter coverage of a batch is measurably more even than plain random sampling (a
      discrepancy or nearest-neighbour statistic in a unit test).

## Tasks
_Added at refinement._

## Technical notes
- Origin: the owner's idea of semantic categories, a prototype shape per object, and theme-specific
  modification (2026-12-22); written up with Claude's refinements in the
  [round 4 handover](../../../handover/2026-12-22-lookdev-round-4.md), "Further down the road".
- Prior art: Houdini digital assets (procedural parameters plus invariants), the archetype-plus-parts
  approach of Spore and No Man's Sky, kitbashing.
- Likely reshapes PBI-036 (themes), PBI-037 (registry, materials into families and slots), PBI-029 (room
  types and recipes) and PBI-058 (the guide for writing kind specs); refine those together.
- SPIKE-002 round 4's dolls and hero props are the first targets a spec must reproduce.
- P5 grows to 13 PBIs with PBI-060: see [Q-25](../../open-questions.md#q-25).

### Room shapes (owner, 2026-12-22)
The board generator will make rooms and areas of many footprints (PBI-030: alcoves, long galleries, big
halls, perhaps L-shapes, [Q-35](../../open-questions.md#q-35)). Everything room-sized the builder makes
must take the footprint as input: floors, walls with their dado, trim and corner pieces (inner corners
too, for L-shapes), wall hangings, rugs sized to the free floor, lamps per area, outdoor hedges and
railings. Specs say which footprints a kind or signature prop fits. The spike only had four
rectangles, so this is untested.

### Room variety (from SPIKE-002 round 5)
The three layers here grow to five in [aesthetic layers](../../../lookdev/aesthetic-layers.md): game,
theme, room type, room style, variation. For this PBI that means:
- A theme kit's room types carry **styles** (floor, walls, lighting, decor, the signature prop's variant),
  picked per room from the seed ([PBI-061](PBI-061-room-styles-within-a-room-type.md)). Two themes may
  share room types and differ only in styles and modifier chain (a theme family: the two offices).
- Kind specs may name **ambient anchors** next to material slots and dressing anchors
  ([PBI-063](../P6-apply-the-look/PBI-063-ambient-animations-per-theme.md)), and some kinds are a room
  type's **signature prop** ([PBI-064](PBI-064-signature-props-per-room-type.md)).
- Room types may be **outdoor** ([PBI-062](PBI-062-outdoor-areas-as-room-types.md)): ground, low boundaries,
  gates.
- Variety is measured per kind here; variety between rooms of one type is measured in PBI-061.

## Test plan
_Added at refinement._

## Log
- 2026-12-22 — Created as draft (owner request after the SPIKE-002 round 3 review: an asset builder for
  heterogeneous objects, spec-driven, fitting a local theme and a global game aesthetic).
- 2026-12-22 — Owner: semantic room categories, a prototype shape per kind, and per-theme changes to
  colour, texture and shape (office plain, space metal, snow lights and branches). Rewritten around
  prototypes plus a modifier chain; seeded low-discrepancy sampling instead of Mandelbrot for
  parameters (Mandelbrot as a motif source); live generation; the CLI split off as PBI-060.
- 2026-12-22 — SPIKE-002 round 5: added the "Room variety" note (room styles, ambient anchors, signature
  props, outdoor room types; PBI-061 to PBI-064, [aesthetic layers](../../../lookdev/aesthetic-layers.md)).
  Scope and status unchanged.
- 2026-12-22 — Owner (after SPIKE-002 round 5): added "Room shapes": room-sized pieces take the footprint as input. Status unchanged.
