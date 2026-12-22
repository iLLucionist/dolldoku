---
id: PBI-029
title: Define the manor theme for generation
phase: P4
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-015]
plan_ref: "Phase 5 → 5.6 Themes (data needed by Phase 4)"
created: 2026-12-21
updated: 2026-12-22
---

# PBI-029 — Define the manor theme for generation

## Why
As a developer, I want the manor theme's generation data (room types with names, size ranges, furniture recipes, an object bank, name and job banks) as pure data, so that the generator has something to draw from.

## Scope
**In:** `src/lib/themes/index.ts` (the `Theme` type, minus visual fields that P5 adds) and `manor.ts` with rooms, recipes, objects and people banks.

**Out:** hues, decor, lighting and the second theme (PBI-036).

## Acceptance criteria
- [ ] The manor theme has enough room types with distinct names to fill a 9×9 case without repeating a name.
- [ ] It has an object bank of named objects, larger than the most objects a case needs ([Q-19](../../open-questions.md#q-19)).
- [ ] Name and job banks cover at least 9 people with unique names.
- [ ] Every furniture kind the theme uses is classified standable or blocking, and every object names the blocking furniture it can sit on ([ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md)).
- [ ] `#lib/themes` has no Three.js or Svelte imports (lint).

## Tasks
_Added at refinement._

## Technical notes
- Where phrases for clue text live (theme vs. a pure registry): [Q-08](../../open-questions.md#q-08). Text language: [Q-06](../../open-questions.md#q-06).

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft.
- 2026-12-21 — Updated for [ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md): furniture is standable or blocking, objects are props on blocking furniture, rules are predicates.
- 2026-12-22 — PBI-059 keeps room types (bathroom, garden, office…) separate from object kinds: room-type recipes name kinds, each kind is one prototype reused across room types; refine together.
