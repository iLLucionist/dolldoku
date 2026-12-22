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
updated: 2026-12-22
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
- [ ] **Room shapes vary** (owner, 2026-12-22): across many seeds, rooms and areas come in a measured spread of footprints, from small alcoves (1×2, 2×2) through long galleries (1×4, 2×4) to big halls (3×3, 3×4), not one blocky size. A seed's rooms differ from each other, and boards differ from seed to seed. Report the distribution of footprints (bounding box w×h, cell count, aspect ratio, and how many are not rectangles) in the test, with a minimum spread per board size.

## Tasks
_Added at refinement._

## Technical notes
- Unique names: [Q-09](../../open-questions.md#q-09).
- **Room shape variety** (owner, 2026-12-22): region growing alone tends toward blobs of similar size. Steer it: draw a target footprint per room from the seed (a size class and an aspect ratio, weighted per board size and per theme), grow toward it, and reject boards whose shape spread is too narrow. Whether rooms may be L-shaped or must be rectangles is [Q-35](../../open-questions.md#q-35). Room types get assigned by footprint, not only by cell count (a long thin room suits a gallery or corridor, a square one a hall). The asset side must build any footprint the generator makes (PBI-031, PBI-059, PBI-061).

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft.
- 2026-12-22 — Owner (after SPIKE-002 round 5): room and area shapes must vary (footprints, aspect ratios, maybe L-shapes); added an acceptance criterion and a note, Q-35. Status unchanged.
