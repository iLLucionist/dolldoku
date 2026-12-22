---
id: PBI-062
title: Add outdoor areas as room types
phase: P5
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: could        # must | should | could
size: L                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-030, PBI-059, PBI-061]
plan_ref: "SPIKE-002 round 5 (owner question, 2026-12-22); Phase 4 → 4.1 Layout; Phase 5 → 5.6 Themes; docs/lookdev/aesthetic-layers.md → 3"
created: 2026-12-22
updated: 2026-12-22
---

# PBI-062 — Add outdoor areas as room types

## Why
As a player, I want cases that are partly or wholly outdoors (a garden, a yard, a frozen pond), so that
themes aren't limited to houses.

SPIKE-002 round 4 built a Christmas garden: four areas (a fir grove, a lit glasshouse, a frozen pond, a
snowman lawn) behind snow-capped low hedges, railings and palings with brick gateposts. It works as a look,
but the plan only knows indoor rooms with walls, floors and doors.

## Scope
**In:**
- **An `outdoor` flag on a room type** that changes its build: ground instead of floor (lawn, gravel,
  snow, ice), low boundaries instead of walls (hedges, railings, palings, low brick walls, with gateposts),
  gates instead of doors, no wall hangings, and weather (snowfall, frost) that belongs to outdoor areas.
- **Layout:** where outdoor areas may go. Either a theme is all outdoors (the garden), or a mixed board
  keeps its outdoor areas on the board's edge (a terrace, a yard); the rule comes from
  [Q-34](../../open-questions.md#q-34).
- **Rules:** as Q-34 decides. Proposed: an outdoor area is a room for every rule and clue; hedges and
  railings are walls; gates are doors (visual only).
- **Clue text:** each outdoor room type has its own preposition ("in the glasshouse", "by the pond", "on
  the lawn").
- **The surroundings are not rooms:** the lodge's snow field and firs around the house stay decoration
  (the table and background, [PBI-047](../P6-apply-the-look/PBI-047-background-table-and-room.md)).

**Out:**
- Weather or seasons that change the logic.
- More than one storey, roofs.

## Acceptance criteria
- [ ] An all-outdoor theme generates valid cases for many seeds, under the same tests as PBI-030.
- [ ] In a mixed theme, outdoor areas follow the placement rule from Q-34 for many seeds.
- [ ] Boundaries read as boundaries from the main view and Top, also in grayscale (round 4's garden hedges
      read low and plain).
- [ ] Clue text uses each outdoor room type's preposition.

## Tasks
_Added at refinement._

## Technical notes
- Spike seams to start from: `Exterior` and the wall heights in `src/routes/(dev)/lookdev/house.ts` (a
  garden uses low hedges or fences), `snowCapInner`, `theme-garden*.ts`. Gaps it hit: no exterior door,
  outside pieces go in `furniture`.
- Low boundaries never need the cutaway; check that the cutaway logic leaves them alone.
- Priority `could`: the POC themes (manor, ski lodge) are indoors. It becomes `should` if a garden theme is
  planned for the launch around Christmas. `opus-medium` while Q-34 keeps the rules unchanged; if outdoor
  areas get their own rules, the rules part goes to `opus-high` in P2's rule PBIs instead.

## Test plan
_Added at refinement._

## Log
- 2026-12-22 — Created as draft (SPIKE-002 round 5: the Christmas garden showed outdoor areas work as a
  look; see [aesthetic layers](../../../lookdev/aesthetic-layers.md)). Added Q-34.
