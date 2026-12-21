---
id: PBI-028
title: Count solutions with a solver
phase: P4
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: L                # S | M | L
model: opus-high       # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-020]
plan_ref: "Phase 4 → 4.4 Solver"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-028 — Count solutions with a solver

## Why
As a developer, I want `countSolutions(case, clues, limit)` to tell me whether a clue set has 0, 1 or many solutions, so that the generator can guarantee every case is uniquely solvable.

## Scope
**In:** `src/lib/case/solver.ts`: per-suspect domains filtered by single-person clues, smallest-domain-first backtracking with row/column bitmasks, multi-person and room clues checked as soon as decidable, the victim on the last free cell, stop at `limit`. Covers every clue kind in [rules.md](../../../rules.md).

**Out:** clue generation (PBI-033).

## Acceptance criteria
- [ ] `countSolutions(hand01, hand01.clues)` is exactly 1.
- [ ] Small fixtures with known 0, 1 and 2+ solutions return the right answer.
- [ ] Agrees with brute force (validator over all permutations) on random small boards.
- [ ] N ≤ 9 runs in milliseconds on typical cases (measured).

## Tasks
_Added at refinement._

## Technical notes
- Whether the victim-room rule may prune, or only clues count: [Q-18](../../open-questions.md#q-18).
- Domains come from the case's rule set (free cells under `default` or `sheet`, [ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md)).
- Prior art: this is a well-known problem. Sudoku and logic-grid generators count solutions the same way (backtracking with constraint propagation, most-constrained variable first, stop at 2); exact-cover formulations (Knuth's Algorithm X / dancing links) are an option if plain backtracking is too slow. What's new here is only our clue semantics, which PBI-017 to PBI-019 already pin down with tests. Opus high because a solver bug can look right; drop to medium at refinement if it goes smoothly.

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft.
- 2026-12-21 — Updated for [ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md): furniture is standable or blocking, objects are props on blocking furniture, rules are predicates.
