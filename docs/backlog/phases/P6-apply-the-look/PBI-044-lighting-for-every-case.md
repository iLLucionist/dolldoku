---
id: PBI-044
title: Light every case like the golden room
phase: P6
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-043]
plan_ref: "Phase 6 → Lighting"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-044 — Light every case like the golden room

## Why
As a player, I want every case lit the same warm way as the golden room, so that the game feels consistent whatever seed I get.

## Scope
**In:** `Lighting.svelte` from P1 used in `/case/[seed]` for every board size: warm key with soft shadows, shadow camera fitted to the board, cool hemisphere fill, subtle ambient; themes nudge only color and intensity.

**Out:** post-processing (PBI-045).

## Acceptance criteria
- [ ] Boards from 5×5 to 9×9 get crisp shadows (shadow camera fits the board).
- [ ] Manor and ski lodge differ only in light color and intensity, not setup.
- [ ] Side-by-side with the golden room in the PBI Log.

## Tasks
_Added at refinement._

## Technical notes
- Theme `lighting` values map to P1's presets.

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft.
