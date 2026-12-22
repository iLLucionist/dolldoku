---
id: PBI-031
title: Furnish rooms and place objects
phase: P4
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: L                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-030]
plan_ref: "Phase 4 → 4.2 Furnish; ADR 0004"
created: 2026-12-21
updated: 2026-12-22
---

# PBI-031 — Furnish rooms and place objects

## Why
As a player, I want rooms that look lived-in and a handful of objects that matter to the clues, so that the board is both charming and a good puzzle.

## Scope
**In:** `src/lib/gen/furnish.ts` in two steps: **furnish** each room from its theme recipe with standable and blocking furniture (blocking pieces along walls first, then tables, then seating next to tables, beds against walls), then **place objects** from the theme's object bank as props on blocking furniture (each object once per case). Furnishing decides the free cells ([ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md)).

**Out:** the solution (PBI-032).

## Acceptance criteria
- [ ] Every row and every column keeps at least one free cell, and 40–60% of all cells are free ([Q-19](../../open-questions.md#q-19)).
- [ ] Each object appears at most once per case; the number of objects follows [Q-19](../../open-questions.md#q-19).
- [ ] Furniture follows each room type's recipe ranges.
- [ ] Deterministic per seed, using `fork('furnish')`.

## Tasks
_Added at refinement._

## Technical notes
- The plan's 40–60% "occupiable" target applies again, as free cells ([ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md)).
- Each object sits on a blocking piece that suits it (the cake on a table, the book on a shelf), per the theme's object bank.

### Room shapes (owner, 2026-12-22)
Recipes must furnish any footprint the layout makes (PBI-030), from a 1×2 alcove to a 3×4 hall and, if
[Q-35](../../open-questions.md#q-35) allows them, L-shapes: counts scale with the cell count, wall pieces
go along whatever walls the room has, and a recipe may say which footprints it suits (a gallery wants a
long thin room). Test on a fixed set of awkward footprints, not only squares.

### Room variety (from SPIKE-002 round 5)
Later PBIs hook into furnishing ([aesthetic layers](../../../lookdev/aesthetic-layers.md)); keep room for them:
- a room's **style** is picked before furnishing and may swap a kind for another of the same class or
  narrow the recipe's ranges ([PBI-061](../P5-asset-generators/PBI-061-room-styles-within-a-room-type.md));
- a room type's **signature prop** is placed first, as recipe `[1, 1]`, possibly larger than one tile
  ([PBI-064](../P5-asset-generators/PBI-064-signature-props-per-room-type.md)).

Both must leave this PBI's free-cell rules intact, so write furnishing as recipe in, placements out.

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft.
- 2026-12-21 — Updated for [ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md): furniture is standable or blocking, objects are props on blocking furniture, rules are predicates.
- 2026-12-22 — SPIKE-002 round 5: added the "Room variety" note (room styles picked before furnishing, signature props placed first; PBI-061, PBI-064). Scope and status unchanged.
- 2026-12-22 — Owner (after SPIKE-002 round 5): added "Room shapes": recipes furnish any footprint. Status unchanged.
