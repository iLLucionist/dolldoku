---
id: PBI-019
title: Evaluate object, furniture and relative clues
phase: P2
status: ready          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: L                # S | M | L
model: opus-high       # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-017]
plan_ref: "docs/rules.md → Clue kinds: Near an object, Relative to someone else; Rules 3, 4"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-019 — Evaluate object, furniture and relative clues

## Why
As a player, I want clues about objects and about other people checked against my placement, so that the most interesting clues in the game are handled correctly, including "beside" meaning same room only.

## Scope
**In:** evaluation (`satisfied` / `broken` / `open`) for:
- Near an object: `besideObject`, `diagonalToObject`, `besideObjectCount` (including 0, "not beside any object"), `sameRowAsObject`, `sameColAsObject`.
- On or near furniture ([ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md)): `onFurniture`, `notOnFurniture`, `besideFurniture` (any piece of that kind, same room).
- Relative to someone else: `sameRoomAs`, `notSameRoomAs`, `relative` (`above`/`below`/`leftOf`/`rightOf`, somewhere or exactly one), `diagonalTo`.
- The anonymous subject "someone in room X" on `relative` clues: some suspect (never the victim) in room X stands in that relation to the other person.

**Out:**
- Position and room clues (PBI-018).

## Acceptance criteria
- [ ] Every kind above has tests for `satisfied`, `broken` and `open`, using the rules sheet's examples.
- [ ] Given an object on the other side of a wall from Bas, "Bas stood beside the cake" is `broken` (rule 3).
- [ ] Given Bas diagonally next to the cake but across a wall, "diagonally beside the cake" is `broken`.
- [ ] Given Bas with two objects orthogonally adjacent in his room and one more through a wall, `besideObjectCount` 2 is `satisfied` and 3 is `broken`.
- [ ] "Bas stood somewhere above Tom" ignores columns; "exactly one row above" needs Tom's row − 1, any column; left/right versions work on columns.
- [ ] Given "Someone in the kitchen stood exactly one row above Tom", when only the victim is in the kitchen in that row, the clue isn't satisfied by the victim.
- [ ] `diagonalTo` requires the same room.
- [ ] Given Bas beside a bookshelf only through a wall, "Bas stood beside a bookshelf" is `broken`; "Bas was sitting on a chair" is `satisfied` only on a chair cell.

## Tasks
- [ ] PBI-019.T1 — Same-room adjacency helpers (orthogonal and diagonal neighbors within a room)
- [ ] PBI-019.T2 — `besideObject`, `diagonalToObject`, `besideObjectCount`
- [ ] PBI-019.T3 — `sameRowAsObject`, `sameColAsObject`
- [ ] PBI-019.T4 — `sameRoomAs`, `notSameRoomAs`, `diagonalTo`
- [ ] PBI-019.T5 — `relative` with direction and `exact`, plus the anonymous subject
- [ ] PBI-019.T5b — `onFurniture`, `notOnFurniture`, `besideFurniture`
- [ ] PBI-019.T6 — Tests: every kind, three outcomes, wall cases, the victim exclusion
- [ ] PBI-019.T7 — Update docs and tracker

## Technical notes
- Adjacency across a wall: two orthogonal neighbors are "beside" only if they share a room. Doors don't change that (doors are visual only).
- Diagonal "in the same room": both cells in the same room. A room shape can make two diagonal cells same-room while their shared orthogonal neighbors aren't; that still counts.
- The anonymous subject is `open` until it's decidable: `broken` only when no suspect could still satisfy it, `satisfied` as soon as one does.
- Anonymous subjects on other kinds: [Q-22](../../open-questions.md#q-22).

## Test plan
- Vitest: a fixture with an L-shaped room and objects next to walls, to cover the wall and diagonal cases.

## Log
- 2026-12-21 — Created.
- 2026-12-21 — Updated for [ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md): furniture is standable or blocking, objects are props on blocking furniture, rules are predicates. Furniture clue kinds added; size M → L.
