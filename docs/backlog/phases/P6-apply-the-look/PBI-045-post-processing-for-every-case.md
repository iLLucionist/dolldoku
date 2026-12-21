---
id: PBI-045
title: Add post-processing and quality settings to every case
phase: P6
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: L                # S | M | L
model: opus-high       # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-044]
plan_ref: "Phase 6 → Post; Risks → Mobile performance"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-045 — Add post-processing and quality settings to every case

## Why
As a player, I want the full miniature look in every case, and a setting that keeps my phone smooth, so that the game looks great and still plays well.

## Scope
**In:** `PostFX.svelte` in the game: AO → tilt-shift → outline/edge → color grade (one LUT family, one LUT per theme) → grain and vignette; a player-facing quality setting.

**Out:** tilt-shift tuning by zoom (PBI-046).

## Acceptance criteria
- [ ] Every case renders with the full chain; each theme uses its own LUT.
- [ ] Low quality holds a steady frame rate on a mid-range phone.
- [ ] Outlines never hide objects or figures.

## Tasks
_Added at refinement._

## Technical notes
- AO package: [Q-05](../../open-questions.md#q-05).

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft.
