---
id: P2
name: Case model and rules
status: planned        # planned | active | done
milestone: "Rules covered by unit tests"
started:
finished:
---

# P2 — Case model and rules

## Goal
The case data model, the seeded RNG and a rules validator exist as pure, fully tested TypeScript, following [rules.md](../../../rules.md), with one hand-written case that P3 can play.

## Milestone ("done when")
- [ ] Vitest tests pass for a correct placement.
- [ ] Vitest tests pass for each kind of rule violation (row, column, standing on a blocked cell, victim's room), under both rule sets (`default`, `sheet`).
- [ ] Vitest tests pass for every clue kind in [rules.md](../../../rules.md#clue-kinds), true and false.
- [ ] `cases/hand-01.json` loads as a valid `CaseDef` and its solution passes the validator with no violations.
- [ ] `#lib/case` imports nothing from Three.js, Svelte or the DOM (lint-enforced).

## Entry criteria
- P0 done (tooling, lint boundaries, Vitest). P2 doesn't depend on P1's art and may overlap with it if convenient.

## PBIs
| ID | Title | Status | Priority | Size |
|----|-------|--------|----------|------|
| [PBI-015](PBI-015-define-case-types.md) | Define the case types | ready | must | M |
| [PBI-016](PBI-016-seeded-rng.md) | Add the seeded RNG with forks | ready | must | S |
| [PBI-017](PBI-017-validate-board-rules.md) | Validate the board rules | ready | must | M |
| [PBI-018](PBI-018-evaluate-position-and-room-clues.md) | Evaluate position and room clues | ready | must | M |
| [PBI-019](PBI-019-evaluate-object-and-relative-clues.md) | Evaluate object, furniture and relative clues | ready | must | L |
| [PBI-020](PBI-020-hand-write-case-hand-01.md) | Hand-write case hand-01 | ready | must | M |

## Out of scope
- The solver and uniqueness counting (P4, PBI-028). P2 checks a given placement; it doesn't search.
- Clue text generation (P4). Hand-01's clue text is written by hand.
- Anything visual (P3).

## Risks
- The clue set is twice the plan's size → split across PBI-018 and PBI-019; one shared evaluation shape keeps it uniform.
- Ambiguous rules turn into subtle bugs → each clue kind gets a test with the rules sheet's own example; questions go to [open-questions.md](../../open-questions.md).
- Types change once P4 needs more → keep `types.ts` small and documented; changes after P2 go through a PBI.

## Demo
_Filled in at the end of the phase._

## Retro
- Went well:
- Went badly:
- Change for next phase:
