---
id: PBI-032
title: Generate the solution
phase: P4
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-031]
plan_ref: "Phase 4 → 4.3 Solution"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-032 — Generate the solution

## Why
As a developer, I want a random valid placement with a victim and exactly one suspect in the victim's room, so that clues can be generated from it.

## Scope
**In:** `src/lib/gen/solution.ts`: a random row→column permutation over free cells (shuffled backtracking), pick a victim cell whose room holds exactly one other person, assign suspects from the theme's name/job banks.

**Out:** clues (PBI-033).

## Acceptance criteria
- [ ] Every generated solution passes `validate` with no violations.
- [ ] The victim's room always holds exactly one suspect.
- [ ] Retries (new permutation or re-furnish) are capped, and a failing seed is reported.
- [ ] Deterministic per seed, using `fork('solution')`.

## Tasks
_Added at refinement._

## Technical notes
- The victim is a person with no clues ([rules.md](../../../rules.md), rule 5).

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft.
