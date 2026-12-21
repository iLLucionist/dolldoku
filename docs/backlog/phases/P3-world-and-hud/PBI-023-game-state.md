---
id: PBI-023
title: Add the game state
phase: P3
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-017, PBI-018, PBI-019]
plan_ref: "Phase 3 → Game state"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-023 — Add the game state

## Why
As a developer, I want one `Game` class holding the case, placement, selection, notes and derived validation, so that the scene and HUD stay thin and in sync.

## Scope
**In:** `src/lib/state/game.svelte.ts` as in plan.md (case, placement, selectedPersonId, hoverCell, derived `result`), with `place` (move or swap), `clear`, and notes-grid state for PBI-026.

**Out:** UI (other P3 PBIs).

## Acceptance criteria
- [ ] Placing a person on an occupied cell swaps or moves as specified; placing on a blocked cell is refused.
- [ ] `result` is `$derived` from `validate` and updates on every change.
- [ ] Victim handling follows the answer to [Q-17](../../open-questions.md#q-17).
- [ ] Unit tests cover place, swap, clear and the derived result.

## Tasks
_Added at refinement._

## Technical notes
- Runes only; no `$effect` for derived values ([code-style.md](../../../conventions/code-style.md#svelte-5)).

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft.
- 2026-12-21 — Updated for [ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md): furniture is standable or blocking, objects are props on blocking furniture, rules are predicates.
