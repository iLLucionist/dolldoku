---
id: PBI-046
title: Key the tilt-shift to camera zoom
phase: P6
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: should       # must | should | could
size: S                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-045]
plan_ref: "Phase 6 → Tilt-shift tuning"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-046 — Key the tilt-shift to camera zoom

## Why
As a player, I want the sharp band to cover whatever part of the board I'm looking at, so that the miniature blur never hides a tile I need.

## Scope
**In:** tilt-shift band centered on the board and scaled with zoom.

**Out:** other effects.

## Acceptance criteria
- [ ] At every zoom level, the tiles in view are sharp; blur stays at the edges.
- [ ] Works in all four rotations and for 5×5 to 9×9 boards.

## Tasks
_Added at refinement._

## Technical notes
- Update effect uniforms in the render task without allocating.

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft.
