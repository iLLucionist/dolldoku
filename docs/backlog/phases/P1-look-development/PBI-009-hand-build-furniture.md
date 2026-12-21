---
id: PBI-009
title: Hand-build the furniture
phase: P1
status: ready          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: L                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-008]
plan_ref: "Phase 1 → What to build (furniture, house decor)"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-009 — Hand-build the furniture

## Why
As the developer, I want one of each furniture piece built by hand at final quality, so that each kind's outline and proportions are decided before generators exist. Furniture marks where people can stand ([ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md)): chairs, sofas, beds and rugs are standable; tables, bookshelves, plants and lamps are blocking. The difference must read at a glance.

## Scope
**In:**
- One each, placed in the golden room: chair, sofa, table, bookshelf, rug, bed, potted plant, lamp.
- A few decor props: books, candles, a portrait frame.
- Built only from `RoundedBoxGeometry`, `CylinderGeometry` and `LatheGeometry`, as the plan prescribes for generators.
- Each piece as its own component or builder function, so PBI-014 and P5 can lift its values.

**Out:**
- Objects, the blocking clue items (PBI-010).
- Parameters and randomness (P5).

## Acceptance criteria
- [ ] All eight furniture pieces and the decor props are in the golden room, at the scale of a 1-unit tile.
- [ ] Each piece uses only the three base geometries.
- [ ] At game zoom, each piece is nameable in silhouette (checked again in PBI-013).
- [ ] Standable pieces (chair, sofa, bed, rug) and blocking pieces (table, bookshelf, plant, lamp) can be told apart at a glance, in color and in grayscale.
- [ ] A screenshot per piece and one of the furnished room are in the Log.

## Tasks
- [ ] PBI-009.T1 — Chair and sofa
- [ ] PBI-009.T2 — Bed and rug
- [ ] PBI-009.T3 — Table and bookshelf
- [ ] PBI-009.T4 — Potted plant and lamp
- [ ] PBI-009.T5 — Decor props: books, candles, portrait frame
- [ ] PBI-009.T6 — Arrange the room: library and bedroom furnished
- [ ] PBI-009.T7 — Tests: silhouette screenshot of each piece; dispose check (no leaked geometries when leaving the route)
- [ ] PBI-009.T8 — Update docs and tracker (screenshots in Log)

## Technical notes
- Keep the chair's outline rules from plan.md 5.3 in mind (back always the tallest part, width under 0.7), so the hand-built piece is a valid default preset later.
- Figures sit on chairs and sofas, lie on beds and stand on rugs; blocking pieces never carry a figure, so they can be tall ([ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md)).
- Lamp: blocking furniture, like the table, bookshelf and plant.

## Test plan
- Manual: rotate through four views; each piece reads at default zoom and on a phone-size window.
- Manual: navigate away from `/lookdev` and back a few times; renderer info shows no growing geometry count.

## Log
- 2026-12-21 — Created.
- 2026-12-21 — Updated for [ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md): furniture is standable or blocking, objects are props on blocking furniture, rules are predicates.
