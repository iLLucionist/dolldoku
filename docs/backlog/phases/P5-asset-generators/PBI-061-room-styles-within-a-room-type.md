---
id: PBI-061
title: Give room types style variants, chosen per room from the seed
phase: P5
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: should       # must | should | could
size: L                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-059, PBI-036, PBI-031]
plan_ref: "SPIKE-002 round 5 (owner question, 2026-12-22); Phase 4 → 4.2 Furnish; Phase 5 → 5.6 Themes; docs/lookdev/aesthetic-layers.md → 4"
created: 2026-12-22
updated: 2026-12-22
---

# PBI-061 — Give room types style variants, chosen per room from the seed

## Why
As a player, I want two rooms of the same type to look like different rooms, so that boards of one theme
don't repeat themselves from case to case.

Today a room type has one recipe and one look. SPIKE-002 round 4 showed what a room style adds: the office's
open plan became a warehouse with a plant wall, its break room a 1970s den with foosball and neon, its
meeting room got a story wall. Same room types, very different rooms. This is layer 4 of the
[aesthetic layers](../../../lookdev/aesthetic-layers.md).

## Scope
**In:**
- **A room style as theme-kit data** (pure, in `themes`): an id and name bank (so a style can name the
  room, e.g. "Warehouse Floor"), floor and wall material families and hues inside the role ranges, trim
  (dado, wainscot, cornice), lighting (which lamp kinds, warm or cool), decor bank, the signature prop's
  variant ([PBI-064](PBI-064-signature-props-per-room-type.md)), ambient anchors
  ([PBI-063](../P6-apply-the-look/PBI-063-ambient-animations-per-theme.md)), and a weight.
- **Small recipe swaps:** a style may swap one furniture kind for another of the same class (standable or
  blocking, [ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md)) and narrow the room type's
  ranges, never widen them or add kinds the theme doesn't have.
- **A pick per room from the seed**, before furnishing, on its own stream (`fork('styles')`), so adding
  a style never changes the layout.
- **Variety at the room level:** two rooms of one type on one board never share a style while the type has
  more than one; across seeds every style is used, spread evenly (the same low-discrepancy idea as
  PBI-059, applied to styles).
- **Theme families:** two themes may share room types and recipes and differ only in styles and modifier
  chain. The proof is the two offices from SPIKE-002 round 5: the office (Victorian with modern tech) and
  the 1980s mainframe office, both on open plan, private office, break room and meeting room. A separate
  PBI only if a family needs more than shared data (it shouldn't).

**Out:**
- Signature props themselves (PBI-064), ambient effects (PBI-063), outdoor areas
  ([PBI-062](PBI-062-outdoor-areas-as-room-types.md)).
- New furniture kinds or generators.

## Acceptance criteria
- [ ] Given a room type with at least two styles, when a board has two rooms of that type, then they get
      different styles and different names.
- [ ] Over 100 seeds, every style of every room type is picked, and the spread is measurably more even
      than independent random picks (a unit test).
- [ ] A style can't change `STYLE`, the role ranges, or a recipe beyond its room type's ranges: a type
      error or a test fails if it tries.
- [ ] The same seed gives the same style per room; changing a theme's styles leaves the layout unchanged.
- [ ] A contact sheet shows one room type in each of its styles: clearly different, clearly the same theme,
      judged per [visual asset testing](../../../conventions/visual-asset-testing.md).
- [ ] The two offices are one family in data: a test shows they share room types and recipes.

## Tasks
_Added at refinement._

## Technical notes
- Seed in the spike: `RoomStyle` in `src/routes/(dev)/lookdev/house.ts` (dado, wainscot, trim, pediment)
  per room, and the round 4 office rooms. Seam gaps the spike hit that a style needs: per-wall paint,
  per-room fill light, lamps per mood ([SPIKE-002](../P1-look-development/SPIKE-002-tilt-shift-vibe-check.md),
  "What the theme test shows").
- [Q-09](../../open-questions.md#q-09) proposes each room type at most once a case. Styles make repeated
  types tellable apart ("Blue Bedroom", "Nursery"); decide Q-09 before refining this PBI. If Q-09 stays as
  proposed, styles still give variety across cases.
- Size L because it touches theme data, the generator and the builder; split into "data and pick" and
  "build and sheet" if it grows. `opus-medium`: the work is spelled out, the logic is a seeded pick.

- **Room shapes** (owner, 2026-12-22): styles and signature props must work on every footprint the layout
  makes (PBI-030): a style may name the footprints it suits, and the pick filters by the room's shape.

## Test plan
_Added at refinement._

## Log
- 2026-12-22 — Created as draft (SPIKE-002 round 5: the owner asked whether rooms of one type can vary;
  see [aesthetic layers](../../../lookdev/aesthetic-layers.md)). Theme families noted here rather than in
  their own PBI.
- 2026-12-22 — Owner (after SPIKE-002 round 5): styles must work on every room footprint (PBI-030 shape variety). Status unchanged.
