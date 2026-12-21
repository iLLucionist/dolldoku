---
id: PBI-042
title: Build the lab route and silhouette check
phase: P5
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: L                # S | M | L
model: opus-high       # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-054, PBI-038, PBI-039, PBI-040]
plan_ref: "Phase 5 → 5.7 /lab route; Risks → silhouette check in CI"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-042 — Build the lab route and silhouette check

## Why
As a developer, I want a gallery of 100 seeds per kind and an automatic silhouette check, so that I catch unreadable models before players do.

## Scope
**In:** dev-only `/lab` (`src/routes/(dev)/lab/`, using only `assets`' and `themes`' public APIs) with a grid of 100 seeds per kind, theme and seed controls, a silhouette toggle (black on white from the game angle), and an offscreen IoU check against each kind's reference outline, flagging anything under a threshold; run in CI.

**Out:** screenshot regression tests of whole cases (P6).

## Acceptance criteria
- [ ] `/lab` shows 100 generated models per furniture and object kind, with theme and seed controls.
- [ ] The silhouette check reports an IoU per model and flags failures below the threshold.
- [ ] The check runs in CI and fails the build on any failure.

## Tasks
_Added at refinement._

## Technical notes
- Reuses the silhouette override from PBI-013.
- Renders through the shared render setup (PBI-054); the silhouette IoU check becomes part of the deterministic check suite (PBI-055), see [visual asset testing](../../../conventions/visual-asset-testing.md#3-deterministic-checks-in-code).

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft.
