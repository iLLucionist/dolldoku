---
id: PBI-030
title: Generate room layouts
phase: P4
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: L                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-016, PBI-029]
plan_ref: "Phase 4 → 4.1 Layout"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-030 — Generate room layouts

## Why
As a player, I want every case to have a fresh floor plan of named rooms, so that no two cases feel the same.

## Scope
**In:** `src/lib/gen/layout.ts`: region growing from K seed cells (room count ≈ N−1 … N+1), reject rooms under 2 or over 2N cells, room types and unique names from the theme by size, doors via a random spanning tree plus 1–2 extra edges.

**Out:** furniture and objects (PBI-031).

## Acceptance criteria
- [ ] For many seeds, every cell is in exactly one connected room, and sizes are within limits.
- [ ] Room names are unique within each case.
- [ ] Every room is reachable through doors.
- [ ] The same seed gives the same layout; uses only `fork('layout')`.

## Tasks
_Added at refinement._

## Technical notes
- Unique names: [Q-09](../../open-questions.md#q-09).

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft.
