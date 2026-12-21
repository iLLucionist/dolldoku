---
id: PBI-017
title: Validate the board rules
phase: P2
status: ready          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-015]
plan_ref: "Phase 2 → Rules validator; docs/rules.md → Rules 1, 2, 5"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-017 — Validate the board rules

## Why
As a player, I want the game to tell me which placements break the rules, and who the murderer is once I'm done, so that the HUD can light up conflicts and announce the result.

## Scope
**In:**
- `src/lib/case/rules.ts`: `validate(c, placement)` returning `{ complete, violations, victimCell?, murdererId? }`, with violations carrying the cells involved so the HUD can highlight them.
- Rule 1: at most one person per row and per column (two people in a row is a violation).
- Rule 2, per the case's rule set: `default`, nobody on a blocked cell (blocking furniture or an object); `sheet`, nobody on an object ([ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md)).
- Board rules as a list of named predicates; `validate` evaluates the case's rule set.
- Rule 5: the victim lies on the last free cell; the murderer is the only suspect in the victim's room.
- A hook for clue evaluation (PBI-018 and PBI-019 plug into it); clue results are reported as violations when broken.

**Out:**
- The individual clue kinds (PBI-018, PBI-019).
- Counting solutions (P4).

## Acceptance criteria
- [ ] Given the correct solution of a fixture case, `validate` returns `complete: true`, no violations, and the right `murdererId`.
- [ ] Given two people in the same row, there's a `row` violation listing both cells; the same for columns.
- [ ] Given a person on a blocked cell (blocking furniture or an object), there's a `blocked` violation for that cell; under the `sheet` rule set, only object cells count.
- [ ] Given all suspects placed without row or column clashes, `victimCell` is the one cell left in the free row and free column; if that cell holds an object, there's a violation.
- [ ] Given a complete placement where the victim's room has zero or two-plus suspects, there's a `victimRoom` violation and no `murdererId`.
- [ ] Given a partial placement, `complete` is `false` and only rule breaks that already exist are reported (nothing for unplaced people).
- [ ] Violations are returned in a deterministic order.

## Tasks
- [ ] PBI-017.T1 — Result and violation types; `validate` skeleton
- [ ] PBI-017.T2 — Rows, columns and blocked cells, as rule-set predicates (`default` and `sheet`)
- [ ] PBI-017.T3 — Victim cell derivation and the victim-room/murderer rule
- [ ] PBI-017.T4 — Clue evaluation hook (three-valued: satisfied / broken / open)
- [ ] PBI-017.T5 — Tests: one per acceptance criterion, on small fixture cases
- [ ] PBI-017.T6 — Update docs and tracker

## Technical notes
- The validator accepts a placement with or without the victim. If the victim is in it, check that it's on the derived cell; how the game handles the victim is [Q-17](../../open-questions.md#q-17).
- Rule 5 as a *validation* is a consequence check; whether the *solver* may use it to deduce is [Q-18](../../open-questions.md#q-18).
- Clue evaluation returns `satisfied`, `broken` or `open` (not decidable yet with this partial placement). Only `broken` becomes a violation. The Notebook (P3) uses all three.
- Keep it allocation-light: P4's generator calls it a lot. But correctness first; the solver has its own fast path.

## Test plan
- Vitest with hand-made 3×3 and 4×4 fixtures for each rule.

## Log
- 2026-12-21 — Created.
- 2026-12-21 — Updated for [ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md): furniture is standable or blocking, objects are props on blocking furniture, rules are predicates.
