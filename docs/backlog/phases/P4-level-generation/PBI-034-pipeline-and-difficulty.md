---
id: PBI-034
title: Assemble the pipeline and grade difficulty
phase: P4
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-033]
plan_ref: "Phase 4 → Pipeline; 4.5 Grade (POC); Done when"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-034 — Assemble the pipeline and grade difficulty

## Why
As a developer, I want one `generate(seed)` that runs seed → theme → layout → furnish → solution → clues → minimize → grade → `CaseDef`, proven over 1,000 seeds, so that the generator is trustworthy.

## Scope
**In:** `src/lib/gen/generate.ts`; a POC difficulty score (solver backtracks plus clue count); a Vitest run over 1,000 seeds that logs timing and the difficulty spread.

**Out:** the worker and routes (PBI-035).

## Acceptance criteria
- [ ] 1,000 random seeds each produce a case that passes `checkCaseShape`, `validate` on its solution, and `countSolutions === 1`.
- [ ] The same seed always produces an identical `CaseDef` (deep equality).
- [ ] Timing (mean, worst) and difficulty spread are logged and noted in the PBI Log.

## Tasks
_Added at refinement._

## Technical notes
- A human-style technique grader is a later improvement, not in this PBI.
- Case progression ("cases get harder") isn't in scope: [Q-21](../../open-questions.md#q-21).

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft.
