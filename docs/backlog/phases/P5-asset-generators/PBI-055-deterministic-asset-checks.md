---
id: PBI-055
title: Run deterministic checks on generated assets
phase: P5
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: L                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-054]
plan_ref: "docs/conventions/visual-asset-testing.md → 3 Deterministic checks"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-055 — Run deterministic checks on generated assets

## Why
As a developer, I want everything about an asset that a program can measure checked in code and in CI, so that broken assets are caught cheaply and the vision-model review only sees assets worth judging.

## Scope
**In:** the checks from [visual asset testing → 3](../../../conventions/visual-asset-testing.md#3-deterministic-checks-in-code):
- in Vitest, on geometry: dimensions, pivot and ground line, palette within role and theme ranges, `STYLE` bevel and minimum thickness, polycount;
- in `tools/asset-qa/`, on images: visual regression against golden images, transparency, file names;
- one QA config with the thresholds;
- a CI step.

**Out:** the silhouette overlap check (PBI-042, which joins this suite); the judge (PBI-056).

## Acceptance criteria
- [ ] Each check has a test with a passing and a failing asset.
- [ ] A render that differs from its golden image beyond the tolerance fails, with a diff image.
- [ ] An asset that fails any check is excluded from the judge's contact sheets.
- [ ] The checks run in CI and fail the build on any failure.

## Tasks
_Added at refinement._

## Technical notes
- Reads `STYLE` and palette role ranges, never changes them; a range that turns out wrong needs a new ADR superseding the look ADR (PBI-014).
- Threshold values: [Q-27](../../open-questions.md#q-27).
- PBI-048 (P6) reuses the image-diff code and golden-image layout for whole-case screenshots.

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft (visual asset testing).
