---
id: PBI-024
title: Place people by picking tiles
phase: P3
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-022, PBI-023]
plan_ref: "Phase 3 → Scene (Picking); HUD (Feedback)"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-024 — Place people by picking tiles

## Why
As a player, I want to select a suspect, click a tile to place them, and see the row, column and room I'm pointing at, so that placing people is quick and conflicts are obvious.

## Scope
**In:** `interactivity()` from `@threlte/extras`; click a tile to place the selected person; click a placed figure to pick it up; hover highlights the row, column and room; conflicts tint the row/column red.

**Out:** the tray and cards themselves (PBI-025).

## Acceptance criteria
- [ ] Given a selected suspect, when I click a free tile, the suspect appears there; clicking a blocked tile does nothing (with feedback).
- [ ] Clicking a placed figure picks it up again.
- [ ] Hovering a tile highlights its row, column and room; two people in a row tint that row red.
- [ ] Hovering a tile shows whether it's free; a setting shows all free cells at once ([ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md)).
- [ ] Works with touch on a phone-size screen.

## Tasks
_Added at refinement._

## Technical notes
- Highlight with shared materials or a shader uniform; no per-hover allocations.

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft.
- 2026-12-21 — Updated for [ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md): furniture is standable or blocking, objects are props on blocking furniture, rules are predicates.
