---
id: PBI-022
title: Show placeholder furniture, objects and figures
phase: P3
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-021]
plan_ref: "Phase 3 → Scene (Objects, People)"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-022 — Show placeholder furniture, objects and figures

## Why
As a player, I want furniture, objects and people on the board as simple shapes, so that I can play the puzzle before real models exist, and can always tell blocking objects from furniture.

## Scope
**In:** `ObjectMesh.svelte` and `Figure.svelte` with placeholder geometry: one box shape per furniture kind (distinct outline each), an object marker in P1's object treatment, people as a capsule plus a sphere colored by `look.hue`.

**Out:** generated models (P5).

## Acceptance criteria
- [ ] Every furniture kind has a distinct placeholder outline; objects are unmistakable as objects.
- [ ] People show on their placed cells; unplaced people don't appear on the board.
- [ ] A figure on a furniture cell sits on top of it visibly (furniture is standable).
- [ ] Repeated placeholders use `InstancedMesh` or shared geometry.

## Tasks
_Added at refinement._

## Technical notes
- Posing on tables or shelves: [Q-20](../../open-questions.md#q-20).

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft.
