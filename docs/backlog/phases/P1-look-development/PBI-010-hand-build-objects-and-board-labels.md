---
id: PBI-010
title: Hand-build objects, room names and board labels
phase: P1
status: ready          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-008]
plan_ref: "docs/rules.md → Board; ADR 0004"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-010 — Hand-build objects, room names and board labels

## Why
As a player, I want to see at a glance which cells hold an object (nobody can stand there), what each room is called, and which row and column a cell is in, so that I can read the clues against the board. The rules sheet makes all three part of the game ([rules.md](../../../rules.md), [ADR 0004](../../../decisions/0004-rules-sheet-supersedes-plan-rules.md)).

## Scope
**In:**
- 3–4 hand-built objects in the golden room (for example a cake, a teapot, a tennis racket, a potted plant), as props: on blocking furniture (the cake on the table, the book on the shelf) or standing alone as a blocking item (a large potted plant). Recognizable and nameable at game zoom ([ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md)).
- A room nameplate inside each room ("Library", "Bedroom"), readable at game zoom.
- Row and column labels along the board edges: letters for columns (A–E), numbers for rows (1–5), row 1 at the top in the default view.
- How labels and nameplates behave when the camera rotates (they stay readable).

**Out:**
- Object generators and the full object bank (P5, P4 themes).
- The HUD object legend (P3).

## Acceptance criteria
- [ ] Given the golden room, I can point to every object cell without being told which they are, in color and in grayscale.
- [ ] Every object reads as a named prop, distinct from the furniture it sits on, also in silhouette mode (checked with PBI-013).
- [ ] Each room shows its name inside the room, readable at default zoom on a phone-size window.
- [ ] Column letters and row numbers are visible along the edges, and stay readable in all four rotations.
- [ ] The chosen treatment is described in one paragraph in the Log, with screenshots.

## Tasks
- [ ] PBI-010.T1 — Try 2–3 prop treatments (scale, color role, a subtle highlight) for props on furniture; pick one
- [ ] PBI-010.T2 — Build 3–4 objects in that treatment
- [ ] PBI-010.T3 — Room nameplates (3D text, decal or HTML overlay: pick by readability)
- [ ] PBI-010.T4 — Row and column edge labels, and their behavior under rotation
- [ ] PBI-010.T5 — Tests: grayscale and phone-size screenshots; four rotations
- [ ] PBI-010.T6 — Update docs and tracker (screenshots and decision paragraph in Log)

## Technical notes
- No 2D-style circles: the prop itself is the marker ([ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md)). The rules sheet's art style isn't a target.
- Objects may need their own palette role; PBI-014 decides and locks it.
- Rotation vs. "above"/"left of" in clues: [Q-16](../../open-questions.md#q-16). The edge labels are the player's anchor, so whatever is chosen there must work with them.
- Text in the scene: Threlte `@threlte/extras` has a `Text` component (troika); HTML overlays are the alternative. Mind the language question: [Q-06](../../open-questions.md#q-06).

## Test plan
- Manual: grayscale, silhouette and phone-size checks in all four rotations; ask someone to name each object and room.

## Log
- 2026-12-21 — Created.
- 2026-12-21 — Updated for [ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md): furniture is standable or blocking, objects are props on blocking furniture, rules are predicates.
