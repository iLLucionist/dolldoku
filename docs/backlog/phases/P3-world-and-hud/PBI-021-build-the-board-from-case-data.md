---
id: PBI-021
title: Build the board from case data
phase: P3
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: L                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-008, PBI-010, PBI-020]
plan_ref: "Phase 3 → Scene (Board)"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-021 — Build the board from case data

## Why
As a player, I want the board drawn from the case itself (rooms, walls, names, coordinates), so that any case, hand-written or generated, can be played.

## Scope
**In:** `Board.svelte` and `Room.svelte`: floor tiles colored per room, low walls on room borders with door gaps, camera-side wall fade, room nameplates and row/column edge labels in P1's treatment.

**Out:** furniture, objects and figures (PBI-022).

## Acceptance criteria
- [ ] Given `hand-01`, the board shows every room in its own color with walls on every room border and gaps for doors.
- [ ] Each room's name is shown inside it; columns are lettered and rows numbered along the edges.
- [ ] Walls nearest the camera fade in all four rotations.
- [ ] Board size follows the case (5×5 to 9×9) without code changes.

## Tasks
_Added at refinement._

## Technical notes
- Reuses `CameraRig.svelte` from PBI-008; adds HUD rotate buttons in PBI-027.
- Label behavior under rotation: [Q-16](../../open-questions.md#q-16).

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft.
