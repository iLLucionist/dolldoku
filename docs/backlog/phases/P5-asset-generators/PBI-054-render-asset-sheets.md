---
id: PBI-054
title: Render turnaround and contact sheets for assets
phase: P5
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-037, PBI-014]
plan_ref: "Phase 5 → 5.7 /lab route; docs/conventions/visual-asset-testing.md → 1, 2"
created: 2026-12-21
updated: 2026-12-22
---

# PBI-054 — Render turnaround and contact sheets for assets

## Why
As a developer, I want every generated asset rendered the same way into turnaround and contact sheets, automatically, so that assets can be compared, checked and reviewed without hand work.

## Scope
**In:** automating the fixed render setup from PBI-014 ([visual asset testing](../../../conventions/visual-asset-testing.md#1-fixed-render-setup)): five views plus a game-look render per asset, turnaround sheets, contact sheets of at most 4 × 4 labelled cells with `REF` anchors, and file names following the convention. Rendered headlessly by `tools/asset-qa/` through a `(dev)/lab` view.

**Out:** the checks on those images (PBI-055) and the review (PBI-056).

## Acceptance criteria
- [ ] Given an asset id, one command renders its five views, its game-look render and its turnaround sheet.
- [ ] Given a batch, the tool writes contact sheets of at most 4 × 4 cells, each labelled with its asset id, with anchors labelled `REF`.
- [ ] Rendering the same asset twice produces identical images.
- [ ] Uses the same render-setup numbers as PBI-014, from one shared source.

## Tasks
_Added at refinement._

## Technical notes
- Headless rendering approach: [Q-28](../../open-questions.md#q-28).
- Shares the `(dev)/lab` route with PBI-042.

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft (visual asset testing).
- 2026-12-22 — The amandelbrot CLI (PBI-060) will likely drive these sheets (`gen`, `diff` across themes); refine together.
