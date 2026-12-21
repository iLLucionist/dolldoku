---
id: PBI-056
title: Review asset sheets with a VLM judge and approve them
phase: P5
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-055]
plan_ref: "docs/conventions/visual-asset-testing.md → 4, 5, 6"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-056 — Review asset sheets with a VLM judge and approve them

## Why
As the owner, I want a fixed, testable review of what only judgment can decide (style, line thickness, light, readability under tilt-shift, "same world"), with me approving the result, so that generated assets stay in the golden room's world without me inspecting every one by hand.

## Scope
**In:**
- The rubric (`docs/lookdev/asset-rubric.md`) and the structured verdict format, per asset and per criterion, with a reason.
- The review procedure: Claude reads the contact sheets in the coding session; anchors in every sheet.
- A decoy set (other style, wrong angle, wrong line thickness) mixed in at seeded positions, with a recorded catch rate.
- The approval step: the owner approves or rejects; approved assets become references and golden images.

**Out:** automating the judge through an API ([Q-28](../../open-questions.md#q-28)).

## Acceptance criteria
- [ ] A review of one batch produces a verdict file with pass/fail and a reason for every asset and criterion.
- [ ] Every decoy fails on the right criterion; if one slips through, the batch is marked invalid.
- [ ] Approved assets are stored as references and golden images, with who approved them and when.
- [ ] The procedure is written down so any session can run it the same way.

## Tasks
_Added at refinement._

## Technical notes
- The judge checks line thickness and light direction against the values locked in the look ADR (PBI-014); it doesn't change them.
- The judge sees images and the rubric only, not the deterministic check results.

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft (visual asset testing).
