---
id: "0006"
title: "Furniture marks free cells; named props anchor clues; rules as predicates"
status: accepted
date: 2026-12-21
---

# 0006 — Furniture marks free cells; named props anchor clues; rules as predicates

## Context
[ADR 0004](0004-rules-sheet-supersedes-plan-rules.md) followed the owner's rules sheet: only small circled objects block a cell, and furniture is decoration anyone can stand on. In a 2D booklet that works, because the circles are the only thing drawn on a cell. In a 3D dollhouse it reads oddly: a figure on top of a bookshelf or a coffee machine breaks the illusion, and the circles have no natural 3D form.

The owner changed their mind (2026-12-21) on two points:

1. The world itself should show where people can go: chairs, sofas and beds you can obviously sit or lie on; bookshelves and coffee machines you obviously can't. Harder to read at first, but more fun and immersive.
2. Rules should be configurable: simple predicates that, combined, decide which placements are possible ([Q-29](../backlog/open-questions.md#q-29)).

This is close to [plan.md](../plan.md)'s original rule 4 ("occupiable" furniture), combined with the sheet's clue kinds and named objects.

## Decision
**Free and blocked cells (the new default rule 2).**

- Every furniture kind is either **standable** (floor, rug, chair, sofa, bed, and similar theme kinds like a bench) or **blocking** (table, bookshelf, cabinet, plant, lamp, appliances like a coffee machine). The classification is fixed data per kind, in the pure `case` system; themes that add kinds must classify them.
- A cell is **blocked** if it holds blocking furniture or an object. Nobody can stand on a blocked cell. Every other cell is **free**.
- People are posed by what's under them: sitting on chairs and sofas, lying on beds, standing on rugs and floor.

**Named objects stay, as props.**

- Objects (the cake, the book, the running shirt) remain unique, named clue anchors, as in the sheet. In 3D they're props placed on blocking furniture (the cake on the kitchen table, the book on the shelf) or a blocking item of their own (a large potted plant). There are no 2D-style circles; the prop is the marker.
- All of the sheet's object clues still apply ("beside the cake", "beside two objects", "same row as the cake").
- Furniture clues come back from the plan: "Bas was sitting on a chair", "Bas wasn't on a bed", "Bas stood beside a bookshelf".

**Rules are predicates.**

- Every board rule and every clue is a named predicate over a case and a placement, returning `satisfied`, `broken` or `open`. A **rule set** is a list of board-rule predicates.
- The default rule set is the one in [rules.md](../rules.md) after this ADR. The sheet's original ("only objects block") is the alternative rule set `sheet`. Both must pass the validator tests.
- The validator and the solver evaluate whatever rule set the case names. The generator produces cases for the default set.

## Consequences
- The board explains itself, and poses look natural. This replaces [Q-20](../backlog/open-questions.md#q-20) (figures on bookshelves) by making it impossible.
- **Readability becomes critical:** standable vs. blocking must read at a glance, also in grayscale and under tilt-shift. P1 proves it (PBI-009, PBI-013), the visual asset review gets a criterion for it, and the HUD shows free cells on hover, with an optional setting to show them all (PBI-024).
- **Furnishing is part of the logic again** (PBI-031): it must keep every row and column playable, aiming for the plan's 40–60% free cells.
- **More types and clue kinds:** a furniture classification table, furniture clue kinds, and rule sets as data (PBI-015, PBI-017 to PBI-019).
- The sheet's version remains available, so nothing from ADR 0004's work is lost.
- ADR 0004 still holds for everything else: unique room names, letters and numbers for columns and rows, "beside" being same-room only, the victim having no clues, the clue kinds, and the notes grid.

## Alternatives considered
- **Keep the sheet's rule (only objects block)** — faithful to the booklet, but people perched on bookshelves break the 3D world, and the circles have no natural 3D form. Kept as the `sheet` rule set.
- **Furniture only, no named objects** — loses the specific clue anchors ("beside *the* cake"), which make the sheet's clues interesting.
- **Hard-code one rule set** — simpler, but the owner wants to experiment with rules; predicates make that cheap and fit the functional style.
