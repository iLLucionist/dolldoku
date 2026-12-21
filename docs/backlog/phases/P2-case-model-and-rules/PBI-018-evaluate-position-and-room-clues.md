---
id: PBI-018
title: Evaluate position and room clues
phase: P2
status: ready          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-017]
plan_ref: "docs/rules.md → Clue kinds: Where on the board, Which room"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-018 — Evaluate position and room clues

## Why
As a player, I want every clue about where someone stood, or which room they were in, checked against my placement, so that the Notebook can show which clues I've broken.

## Scope
**In:** evaluation (`satisfied` / `broken` / `open`) for:
- Where on the board: `inRow`, `inCol`, `inRowOneOf`, `inColOneOf`, `onCorner`, `notOnEdge` (edge clues like "at the very top" are `inRow`/`inCol` with different text).
- Which room: `inRoom`, `notInRoom`, `inRoomOneOf`, `aloneInRoom`, `roomEmpty`, `besideRoom`.

**Out:**
- Object and relative clues (PBI-019).
- Clue text (hand-written in PBI-020; generated in P4).

## Acceptance criteria
- [ ] Every kind above has tests for `satisfied`, `broken` and (where possible) `open`.
- [ ] Each test uses the rules sheet's own example where there is one (e.g. "Bas stood in row 3 or 5").
- [ ] Given "Bas was the only one in the conservatory", when anyone else, **including the victim**, is in the conservatory, then the clue is `broken`.
- [ ] Given "Bas saw nobody in the kitchen", when anyone, including Bas or the victim, is in the kitchen, then the clue is `broken`; while the kitchen is empty but people are unplaced, it's `open`.
- [ ] Given "Bas stood in a room next to the kitchen, against its wall", the clue is `satisfied` only when Bas is in a different room on a cell orthogonally adjacent to a kitchen cell.
- [ ] `onCorner` and `notOnEdge` work for every board size from 5 to 9.
- [ ] The victim's derived cell (PBI-017) counts for room clues once all suspects are placed.

## Tasks
- [ ] PBI-018.T1 — Row and column kinds, including "one of"
- [ ] PBI-018.T2 — `onCorner`, `notOnEdge`
- [ ] PBI-018.T3 — `inRoom`, `notInRoom`, `inRoomOneOf`
- [ ] PBI-018.T4 — `aloneInRoom`, `roomEmpty` (both count the victim)
- [ ] PBI-018.T5 — `besideRoom`
- [ ] PBI-018.T6 — Tests: every kind, three outcomes, rules-sheet examples
- [ ] PBI-018.T7 — Update docs and tracker

## Technical notes
- One function per kind, dispatched by a `switch` with an exhaustive `never` check, so PBI-019 can extend it safely.
- `open` vs. `broken`: a clue is `broken` only when no completion of the current placement can make it true *for this clue alone*. Example: `aloneInRoom` is broken as soon as a second person is in that room.
- `besideRoom` adjacency crosses the wall by definition (that's the point of the clue); `besideObject` (PBI-019) never does.

## Test plan
- Vitest: a 5×5 fixture with four rooms; per kind, placements for each outcome. Plus a board-size loop for the corner and edge kinds.

## Log
- 2026-12-21 — Created.
