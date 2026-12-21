---
id: PBI-040
title: Generate tables, shelves, plants and lamps
phase: P5
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-037, PBI-056]
plan_ref: "Phase 5 → 5.3, categories/"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-040 — Generate tables, shelves, plants and lamps

## Why
As a player, I want the rest of the furniture to vary per case too, so that rooms look furnished and themed.

## Scope
**In:** generators and outline-safe `paramSpace` for table, shelf, plant and lamp, with the golden-room pieces as default presets.

**Out:** seating and soft furniture (PBI-038).

## Acceptance criteria
- [ ] Its assets pass the deterministic checks (PBI-055), and its contact sheets pass the judge review and are approved by the owner (PBI-056), as in [visual asset testing](../../../conventions/visual-asset-testing.md).
- [ ] Each generator's default params reproduce the golden-room piece.
- [ ] 100 random params per kind keep the kind's outline.
- [ ] Each reads as blocking at a glance (visual review criterion 6, [ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md)), and can carry the objects that sit on it.

## Tasks
_Added at refinement._

## Technical notes
- A furniture plant and an object plant can both exist; keep them visually distinct.

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft.
- 2026-12-21 — Updated for [ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md): furniture is standable or blocking, objects are props on blocking furniture, rules are predicates.
