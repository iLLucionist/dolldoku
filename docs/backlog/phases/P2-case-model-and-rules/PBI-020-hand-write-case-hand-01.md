---
id: PBI-020
title: Hand-write case hand-01
phase: P2
status: ready          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: M                # S | M | L
model: opus-high       # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-018, PBI-019]
plan_ref: "Phase 2 → Hand-written case; docs/rules.md"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-020 — Hand-write case hand-01

## Why
As a player, I want one real, solvable case, so that P3 has something to play before the generator exists, and the rules are proven on a full puzzle.

## Scope
**In:**
- `src/lib/case/cases/hand-01.json`: a 5×5 manor with 4 rooms (each with a unique name), 5 people (4 suspects and the victim), standable and blocking furniture, a few objects as props on blocking furniture, and about 6 clues for the suspects. The victim has no clues.
- A mix of clue kinds from both PBI-018 and PBI-019, including at least one "beside an object", one furniture clue and one relative clue. Uses the `default` rule set.
- Solved on paper first; the step-by-step deduction written in this PBI's Log.
- A loader `loadCase(json): CaseDef` that runs `checkCaseShape` and throws on problems.

**Out:**
- Proving uniqueness by machine (the solver is P4; PBI-028 adds that test).

## Acceptance criteria
- [ ] `loadCase(hand-01)` succeeds with no shape problems.
- [ ] `validate(hand01, hand01.solution)` is `complete` with no violations, and `murdererId` matches the file's `murdererId`.
- [ ] Every clue in the file evaluates to `satisfied` on the solution.
- [ ] The paper deduction in the Log reaches the solution without guessing, using only the clues and rules 1–4.
- [ ] Clue text follows the rules sheet's phrasing, in the language decided in [Q-06](../../open-questions.md#q-06) (English unless answered otherwise).

## Tasks
- [ ] PBI-020.T1 — Design the board on paper: rooms, names, objects, furniture
- [ ] PBI-020.T2 — Choose the solution and the murderer; write clues; solve on paper without guessing
- [ ] PBI-020.T3 — Write `hand-01.json`
- [ ] PBI-020.T4 — `loadCase` with the shape check
- [ ] PBI-020.T5 — Tests: load, validate solution, every clue satisfied; snapshot of the clue texts
- [ ] PBI-020.T6 — Update docs and tracker (deduction steps in Log)

## Technical notes
- Use the manor theme's flavor from plan.md 5.6 for names and jobs (butler, heiress, colonel, cook…), but invent your own people; don't copy any published case.
- Room names should look like the rules sheet's sample: short, unique, readable ("Library", "Kitchen", "Conservatory", "Hall").
- If the paper solve shows the victim-room rule is needed to finish, note it under [Q-18](../../open-questions.md#q-18).

## Test plan
- Vitest as above, plus a test that every person except the victim has at least one clue.

## Log
- 2026-12-21 — Created.
- 2026-12-21 — Updated for [ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md): furniture is standable or blocking, objects are props on blocking furniture, rules are predicates.
