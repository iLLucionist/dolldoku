---
id: "0004"
title: "Rules sheet supersedes the plan's rules"
status: accepted
date: 2026-12-21
---

# 0004 — Rules sheet supersedes the plan's rules

> **Partly superseded by [ADR 0006](0006-furniture-marks-free-cells.md)** (2026-12-21) on what blocks a cell: furniture is standable or blocking, named objects become props on blocking furniture, and rules are configurable predicates. The rest of this ADR still holds.

## Context
[plan.md](../plan.md) Phase 2 defines six rules and nine clue kinds. While the backlog was being set up, the owner supplied the rule set they were given (a Dutch rules sheet, with a sample board). It differs from the plan in ways that change the data model:

- **What blocks a cell.** In the plan, blocking furniture (table, shelf, plant) blocks and seating furniture is "occupiable". In the sheet, only small **objects** (cake, plant, tennis racket) block, and people may stand on any furniture.
- **The victim has no clues.** It lies on the last free cell.
- **"Beside" is orthogonal and in the same room**, never through a wall; there's also "diagonally beside".
- **About 20 clue kinds** instead of 9: row/column choices, corners, edges, room choices, alone in a room, empty room, against a room's wall, object counts, same row as an object, relative position with "exactly", diagonal, and anonymous "someone in room X" clues. The plan's `onObject`/`notOnObject` don't exist, since nobody can stand on an object.
- **Rooms have unique names** shown on the board; **columns are letters and rows are numbers**.
- A **notes grid** for crosses and initials.

The owner chose the sheet over the plan on 2026-12-21, and also chose to follow it for objects vs. furniture in the 3D game.

## Decision
- [docs/rules.md](../rules.md) is the authoritative rule set. Where it and plan.md disagree, rules.md wins.
- plan.md stays unchanged as a historical document; its other sections (build order, stack, generation pipeline, art) still apply.
- **Objects** are small blocking props, one per cell, each named and unique within a case; clues refer to them. **Furniture** is decoration that people can stand on; it never affects the logic.
- The notes grid is part of the P3 HUD.

## Consequences
- `#lib/case/types.ts` departs from the plan's "Core types": objects and furniture are separate; room clues reference a specific room; the clue union covers every kind in rules.md; the victim has no clues (PBI-015).
- The validator and solver handle the larger clue set (PBI-017–019, PBI-028).
- P1 builds a few object props and the board labels (room names, row/column labels) as well as furniture, and the golden room must show objects and furniture as clearly different things (PBI-010).
- P4's "furnish" step splits into decorating with furniture and placing objects; "occupiable" now means "no object" (PBI-031).
- P5 gets an object-prop generator next to the furniture generators (PBI-039).
- The plan's 40–60% occupiable target no longer applies; how many objects a case has is open (Q-19).
- New open questions: text language, camera rotation vs. directions, victim placement, use of the victim-room rule in the solver, anonymous clue scope.

## Alternatives considered
- **Keep the plan's rules** — rejected by the owner; the sheet is the rule set the game must follow.
- **Furniture as the clue objects** (keep blocking furniture, use the sheet's clue kinds) — rejected by the owner; the sheet treats furniture as standable.
- **Both blocking furniture and blocking objects** — more rules for players to learn, and it contradicts the sheet's rule 2.
