---
id: PBI-043
title: Replace the placeholders in-game
phase: P5
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-038, PBI-039, PBI-040, PBI-041, PBI-036]
plan_ref: "Phase 5 → Done when"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-043 — Replace the placeholders in-game

## Why
As a player, I want the real models in every case, so that the game finally looks like a dollhouse instead of boxes.

## Scope
**In:** `ObjectMesh.svelte` and `Figure.svelte` switched to the generators; caching and `InstancedMesh` for repeats; theme-driven palettes in-game.

**Out:** lighting and post for every case (P6).

## Acceptance criteria
- [ ] No placeholder geometry remains in `/case/[seed]`.
- [ ] Manor and ski lodge cases look clearly different.
- [ ] The same seed still produces the same puzzle as before this change ([ADR 0003](../../../decisions/0003-seeded-determinism.md)).

## Tasks
_Added at refinement._

## Technical notes
- Check memory: switching cases disposes the previous case's assets.

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft.
