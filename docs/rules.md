# Game rules

**These rules are authoritative.** They replace the "Rules for our game" section and the `ClueKind` list in [plan.md](plan.md), Phase 2 ([ADR 0004](decisions/0004-rules-sheet-supersedes-plan-rules.md)). They're an English rewrite of the rules sheet the owner supplied on 2026-12-21 (in Dutch). The names in examples (Bas, Tom, the kitchen, the cake) are only examples.

The `code` column suggests identifiers for `#lib/case/types.ts`. PBI-015 settles the final names.

## How a case works

A murder sudoku works like a sudoku, but with people on a floor plan. The board is a grid of cells, divided into rooms. In every case someone has been murdered. Using the clues, you cross out cells until each suspect has only one possible place left. The cell that remains belongs to the victim, and the only suspect in that room is the murderer. You never need to guess: every step follows from the clues.

## Board

- An N×N grid of cells (the plan uses N = 5–9; the sheet's example is 8×8).
- **Columns are letters** (A, B, C…) and **rows are numbers** (1, 2, 3…), with row 1 at the top. A cell is named like `A1`, `H8`.
- The grid is divided into **rooms**. Every room has a **name** that is unique within the case and is shown on the board ("Kitchen", "Conservatory").
- Rooms are separated by walls. Doors are visual only.
- Some cells hold an **object**: a small item such as a cake, a plant or a tennis racket. Each object has a name and appears once per case. A legend lists the case's objects.
- Rooms also hold **furniture** (beds, tables, sofas…). Furniture is decoration: it doesn't affect the rules.

## Rules

1. **Every row and every column holds exactly one person.** The victim counts. A room may hold several people, and a room may be empty.
2. **Nobody can stand on an object.** People can stand anywhere else, furniture included.
3. **"Beside" means orthogonally adjacent and in the same room.** Diagonal doesn't count, and neither does adjacency through a wall. **"Diagonally beside"** means the diagonally adjacent cell, also in the same room.
4. **"Above" means in a higher row** (a smaller row number), whatever the column. **"Exactly one row above"** means the row directly above, in any column. Below, left of and right of work the same way.
5. **The victim has no clues.** The victim lies on the last free cell. **The murderer is the only suspect in the same room as the victim.**
6. Every clue is true in the solution, and the clues together have exactly one solution.

People: N in total, N−1 suspects plus 1 victim. "Someone" in a clue is always a suspect, never the victim.

## Clue kinds

Every clue is about one suspect (the clue's subject, "Bas" below), except the anonymous kind at the end.

### Where on the board

| Example | Meaning | code |
|---------|---------|------|
| Bas stood in row 3. | In that row. With a letter, it's a column. | `inRow`, `inCol` |
| Bas stood in row 3 or 5. | In one of the two rows (or columns). | `inRowOneOf`, `inColOneOf` |
| Bas stood at the very top, in row 1. | Just row 1. The same for bottom, left and right. A text variant of `inRow`/`inCol` for an edge. | `inRow`, `inCol` |
| Bas stood on a corner cell: A1, H1, A8 or H8. | On one of the board's four corners. | `onCorner` |
| Bas didn't stand in row 1 or 8, nor in column A or H. | Not on the board's outer edge. | `notOnEdge` |

### Which room

| Example | Meaning | code |
|---------|---------|------|
| Bas was in the kitchen. | In that room. Also as "not in", and "in the kitchen or the hall". | `inRoom`, `notInRoom`, `inRoomOneOf` |
| Bas was the only one in the conservatory. | Nobody else in the conservatory, not even the victim. So everyone else can be crossed out there. | `aloneInRoom` |
| Bas saw nobody in the kitchen. | Nobody in the kitchen: not Bas, not the victim. | `roomEmpty` |
| Bas stood in a room next to the kitchen, against its wall. | In a different room, on a cell orthogonally adjacent to a kitchen cell. | `besideRoom` |

### Near an object

| Example | Meaning | code |
|---------|---------|------|
| Bas stood beside the cake. | Orthogonally adjacent, in the same room (rules 2 and 3). | `besideObject` |
| Bas stood diagonally beside the cake. | Diagonally adjacent, in the same room. | `diagonalToObject` |
| Bas stood beside two objects. | Count the objects orthogonally adjacent to him, in his room. Also "not beside any object" (count 0). | `besideObjectCount` |
| Bas stood in the same row as the cake. | In that row; the column doesn't matter. The same for column. | `sameRowAsObject`, `sameColAsObject` |

### Relative to someone else

| Example | Meaning | code |
|---------|---------|------|
| Bas was in the same room as Tom. | Together in one room. With "not": in different rooms. | `sameRoomAs`, `notSameRoomAs` |
| Bas stood somewhere above Tom. | In a higher row; the column doesn't matter (rule 4). Also below, left of, right of. | `relative` (`dir`, `exact: false`) |
| Bas stood exactly one row above Tom. | In the row directly above Tom, any column. Left and right work the same way (exactly one column). | `relative` (`dir`, `exact: true`) |
| Bas stood diagonally beside Tom. | Diagonally adjacent to Tom, in the same room. | `diagonalTo` |
| Someone in the kitchen stood exactly one row above Tom. | An anonymous suspect (never the victim) in that room stands in the given relation to Tom. | `relative` with `other` = "someone in room" |

## Playing aids

- **Clue cards:** each suspect's clues are shown together.
- **Notes grid:** a blank copy of the board for puzzling. Put a cross where someone can't stand, or the first letter of a name.

## Not decided by the sheet

These are in [open-questions.md](backlog/open-questions.md): the language of in-game text (Q-06), how directions read when the 3D camera rotates (Q-16), whether the player places the victim (Q-17), whether the solver may use the victim-room rule (Q-18), how many objects a case has (Q-19), and which relations can be anonymous (Q-22).
