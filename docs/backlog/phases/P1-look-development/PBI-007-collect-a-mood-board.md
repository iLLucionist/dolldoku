---
id: PBI-007
title: Collect a mood board
phase: P1
status: ready          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: S                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: []
plan_ref: "Phase 1 → Mood board first"
created: 2026-12-21
updated: 2026-12-22
---

# PBI-007 — Collect a mood board

## Why
As the developer, I want 10–20 reference images with the 3 that define "the look" picked out, so that every visual decision in P1 is made against a fixed target, not memory.

## Scope
**In:**
- 10–20 references: dollhouse and miniature photography, tilt-shift photos, wooden toy furniture, painted figurines, cozy puzzle games.
- The top 3 chosen, with one sentence each on what they define (material, light, color, framing).
- A short look-notes page listing the references (source links) and the top 3.

**Out:**
- Any code.
- Copying anyone's art into the game: references guide, they aren't assets.

## Acceptance criteria
- [ ] `docs/lookdev/mood-board.md` lists 10–20 references with source links.
- [ ] It names the top 3 and what each one defines.
- [ ] Images are stored according to the answer to [Q-04](../../open-questions.md#q-04) (committed or kept local).

## Tasks
- [ ] PBI-007.T1 — Collect 10–20 references across the five kinds
- [ ] PBI-007.T2 — Pick the top 3 and write what each defines
- [ ] PBI-007.T3 — Tests: a second look a day later; still the right 3?
- [ ] PBI-007.T4 — Update docs and tracker (`docs/lookdev/mood-board.md`, docs map)

## Technical notes
- `docs/lookdev/` is new; add it to [docs/README.md](../../../README.md).
- The rules sheet's sample board is useful for *content* (room names, objects, labels), not for art style.

## Test plan
- Review: can someone else, shown the top 3, describe the target look in a sentence?

## Log
- 2026-12-21 — Created.
- 2026-12-22 — Refined from SPIKE-002 round 4: a first board is in `docs/lookdev/mood-board.md` (12 references, top 3: the _Nutshell Studies_, Wendt & Kühn figures, _Lumino City_; direction A, photographed miniature, confirmed by the owner). What's left here: up to eight more references, the second look a day later (T3), Q-04 for images.
