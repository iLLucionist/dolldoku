---
id: PBI-048
title: Add screenshot regression tests
phase: P6
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-045, PBI-047]
plan_ref: "Phase 6 → Regression screenshots"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-048 — Add screenshot regression tests

## Why
As a developer, I want screenshots of fixed seeds × themes compared against saved images, so that a change that breaks the look is caught automatically.

## Scope
**In:** Playwright captures of fixed seeds for each theme, compared against saved baselines with a tolerance, run in CI.

**Out:** the `/lab` silhouette check (PBI-042).

## Acceptance criteria
- [ ] Fixed seeds × both themes are captured and compared in CI.
- [ ] A deliberate visual change fails the test; updating baselines is one documented command.
- [ ] Includes the golden room, if `/lookdev` stays in the repo ([Q-07](../../open-questions.md#q-07)).

## Tasks
_Added at refinement._

## Technical notes
- Playwright isn't in the P0 install list; add it here.
- Reuse the image-diff code and the golden-image layout from PBI-055 (`tests/visual/`), so whole-case screenshots and asset renders are compared the same way.

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft.
