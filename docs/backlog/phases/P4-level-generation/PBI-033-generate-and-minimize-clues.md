---
id: PBI-033
title: Generate and minimize clues with text
phase: P4
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: L                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-028, PBI-032]
plan_ref: "Phase 4 → 4.5 Clues; docs/rules.md → Clue kinds"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-033 — Generate and minimize clues with text

## Why
As a player, I want a small, varied set of clues that leads to exactly one solution, worded like the rules sheet, so that every case is fair and readable.

## Scope
**In:** `src/lib/gen/clues.ts`: all true candidate clues for every suspect and kind (weighted toward object and room clues), minimization while `countSolutions === 1` (prefer at least one clue per suspect; the victim gets none), and text templates per kind following [rules.md](../../../rules.md).

**Out:** clue skins and story text (P7).

## Acceptance criteria
- [ ] Every generated clue set has exactly one solution and every clue is true in it.
- [ ] Removing any single clue makes the case ambiguous (minimal), unless kept for the one-clue-per-suspect preference.
- [ ] Row/column clues are limited as decided in [Q-13](../../open-questions.md#q-13).
- [ ] Clue text for every kind has a snapshot test.

## Tasks
_Added at refinement._

## Technical notes
- Prior art: the standard sudoku-style approach (start from a full solution, list every true clue, remove clues one at a time while the solution stays unique). Nothing novel once the solver is right, so Opus medium.
- Text language [Q-06](../../open-questions.md#q-06); phrase data location [Q-08](../../open-questions.md#q-08); room naming [Q-09](../../open-questions.md#q-09); "above" under rotation [Q-16](../../open-questions.md#q-16); anonymous scope [Q-22](../../open-questions.md#q-22).

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft.
