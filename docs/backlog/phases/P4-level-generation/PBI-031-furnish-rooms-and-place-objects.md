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
updated: 2026-12-21
---

# PBI-031 — Furnish rooms and place objects

## Why
As a player, I want rooms that look lived-in and a handful of objects that matter to the clues, so that the board is both charming and a good puzzle.

## Scope
**In:** `src/lib/gen/furnish.ts` in two steps: **decorate** each room from its theme recipe (furniture is visual only: walls first, then tables, then seating), and **place objects** from the theme's object bank (each object once per case, blocking its cell).

**Out:** the solution (PBI-032).

## Acceptance criteria
- [ ] Every row and every column keeps at least one free cell (no object).
- [ ] Each object appears at most once per case; the number of objects follows [Q-19](../../open-questions.md#q-19).
- [ ] Furniture follows each room type's recipe ranges.
- [ ] Deterministic per seed, using `fork('furnish')`.

## Tasks
_Added at refinement._

## Technical notes
- The plan's 40–60% "occupiable" target no longer applies ([ADR 0004](../../../decisions/0004-rules-sheet-supersedes-plan-rules.md)); object density replaces it.
- Furniture under figures (tables, shelves): [Q-20](../../open-questions.md#q-20).

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft.
