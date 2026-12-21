---
id: PBI-038
title: Generate seating and soft furniture
phase: P5
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: L                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-037, PBI-056]
plan_ref: "Phase 5 → 5.3 (chair example), categories/"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-038 — Generate seating and soft furniture

## Why
As a player, I want chairs, sofas, beds and rugs that vary from case to case but are always recognizable, so that rooms feel hand-made without hurting readability.

## Scope
**In:** generators and outline-safe `paramSpace` for chair, sofa, bed and rug, with the golden room's hand-built pieces as each default preset.

**Out:** other furniture (PBI-040).

## Acceptance criteria
- [ ] Its assets pass the deterministic checks (PBI-055), and its contact sheets pass the judge review and are approved by the owner (PBI-056), as in [visual asset testing](../../../conventions/visual-asset-testing.md).
- [ ] Each generator's default params reproduce the golden-room piece.
- [ ] 100 random params per kind stay within the plan's outline rules (e.g. chair back ≥ 1.6× seat height, width ≤ 0.7).
- [ ] Only `RoundedBoxGeometry`, `CylinderGeometry` and `LatheGeometry` are used.

## Tasks
_Added at refinement._

## Technical notes
- Sitting and lying poses rely on these kinds; keep a seat height and bed surface height exported for PBI-041.

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft.
