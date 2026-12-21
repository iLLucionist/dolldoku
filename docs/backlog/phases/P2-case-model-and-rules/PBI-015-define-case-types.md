---
id: PBI-015
title: Define the case types
phase: P2
status: ready          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: M                # S | M | L
model: opus-high       # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-003]
plan_ref: "Phase 2 → Core types; docs/rules.md; ADR 0004"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-015 — Define the case types

## Why
As a developer, I want one typed model of a case (board, rooms, furniture, objects, people, clues, solution) that matches the rules, so that the validator, solver, generator and scene all speak the same language.

## Scope
**In:**
- `src/lib/case/types.ts`, starting from plan.md's "Core types" and changed where [rules.md](../../../rules.md) requires ([ADR 0004](../../../decisions/0004-rules-sheet-supersedes-plan-rules.md)):
  - `Cell` holds optional `furniture` and optional `object`, separately. A pure table classifies every furniture kind as standable or blocking; a cell is blocked if it holds blocking furniture or an object ([ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md)).
  - `RuleSet`: a named list of board-rule predicate ids; `CaseDef.ruleSet` names it (`default` or `sheet`).
  - `ObjectInstance` has an `id`, a `kind` and a display `name` ("the cake"), unique per case.
  - `Room` has a unique `label` (its name).
  - `Clue` covers every kind in rules.md; room clues reference a room **id**, object clues an object **id**.
  - A clue's subject is a person, or "someone in room X" for the anonymous kind.
  - The victim has no clues.
- Small pure helpers: `cellName(vec)` → `"A1"`, `parseCellName("A1")` → vec, `isFree(cell)`, `cellAt(case, vec)`, `isBlocked(case, vec, ruleSet)`.
- A structural check `checkCaseShape(c)`: N×N cells; every cell in exactly one room and the room's `cells` match; room labels unique; object ids and names unique; N people with exactly one victim; the victim has no clues; every clue reference (person, room, object) exists.

- `case/index.ts`: the system docstring and explicit exports of the types and helpers above, plus `index.test.ts`, the contract test that later PBIs extend ([architecture.md](../../../architecture.md#example-seam)).

**Out:**
- Rule and clue evaluation (PBI-017 to PBI-019).
- Furniture and object *visual* parameters beyond a `params` record (P5).

## Acceptance criteria
- [ ] `types.ts` compiles under strict TS, with a doc comment per type linking rules.md.
- [ ] The `Clue` union has a member for every code in [rules.md → Clue kinds](../../../rules.md#clue-kinds); a type-level test fails if one is missing.
- [ ] `cellName({x:0,y:0})` is `"A1"` and `cellName({x:7,y:7})` is `"H8"`; `parseCellName` round-trips for every cell up to 9×9.
- [ ] Given a case with two rooms labelled "Kitchen", `checkCaseShape` reports it.
- [ ] Given a clue on the victim, or a clue referencing a missing room, object or person, `checkCaseShape` reports it.
- [ ] Given a well-formed fixture case, `checkCaseShape` returns no problems.
- [ ] Every furniture kind is classified standable or blocking; a test fails if a kind is missing from the table.
- [ ] `#lib/case/types.ts` imports nothing outside `#lib/case`.

## Tasks
- [ ] PBI-015.T1 — Board types: `Vec`, `Cell`, `Room`, `FurnitureInstance`, `ObjectInstance`
- [ ] PBI-015.T2 — People and `CaseDef`
- [ ] PBI-015.T3 — The `Clue` union for all kinds in rules.md, with the subject type
- [ ] PBI-015.T4 — Cell naming helpers and `isFree`/`cellAt`
- [ ] PBI-015.T5 — `checkCaseShape` structural check
- [ ] PBI-015.T6 — Tests: helpers, shape check (good and each bad case), exhaustive-kind type test
- [ ] PBI-015.T7 — Update docs and tracker (glossary if names changed; note departures from plan.md in Technical notes)

## Technical notes
- Coordinates: `x` = column (0 = A), `y` = row (0 = row 1, the top). "Above" = smaller `y` (rules.md rule 4).
- Suggested shape (adjust freely, keep it documented):

```ts
export type FurnitureKind = 'chair' | 'sofa' | 'bed' | 'rug' | 'table' | 'shelf' | 'plant' | 'lamp';
export interface ObjectInstance { id: string; kind: string; name: string; params: Record<string, number | string> }
export interface Cell { pos: Vec; roomId: string; furniture?: FurnitureInstance; object?: ObjectInstance }
export type Dir = 'above' | 'below' | 'leftOf' | 'rightOf';
export type Subject = { personId: string } | { someoneInRoom: string };
export type ClueKind =
  | { kind: 'inRow'; row: number } | { kind: 'inRowOneOf'; rows: [number, number] }
  | { kind: 'onCorner' } | { kind: 'notOnEdge' }
  | { kind: 'inRoom'; roomId: string } | { kind: 'aloneInRoom'; roomId: string }
  | { kind: 'besideObjectCount'; count: number }
  | { kind: 'relative'; dir: Dir; exact: boolean; otherId: string }
  // …every kind in rules.md
export type Clue = ClueKind & { id: string; subject: Subject; text: string };
```

- The plan's `CategoryId` and its `ObjectInstance` (furniture) become `FurnitureKind` and `FurnitureInstance`; `ObjectInstance` now means a clue object. Say so in a comment to avoid confusion with plan.md.
- Object kinds and furniture phrases needed by pure code (clue text in P4) must live in pure modules, not in `#lib/assets/registry.ts`: [Q-08](../../open-questions.md#q-08).
- Rooms are referenced by id in clues and by `label` in text: [Q-09](../../open-questions.md#q-09).
- Which relations can be anonymous: [Q-22](../../open-questions.md#q-22). Allow it on `relative` only (as on the rules sheet) unless answered otherwise.

## Test plan
- Vitest: helpers; `checkCaseShape` on one good fixture and one fixture per problem.
- Type test (`expectTypeOf` or an exhaustive `switch` with `never`) that every rules.md kind exists.

## Log
- 2026-12-21 — Created.
- 2026-12-21 — Updated for [ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md): furniture is standable or blocking, objects are props on blocking furniture, rules are predicates.
