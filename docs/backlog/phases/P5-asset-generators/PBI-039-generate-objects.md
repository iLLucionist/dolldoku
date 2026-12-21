---
id: PBI-039
title: Generate objects
phase: P5
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-037, PBI-056]
plan_ref: "docs/rules.md → Board (objects); ADR 0004"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-039 — Generate objects

## Why
As a player, I want every object in a case (the cake, the tennis racket) to be a recognizable little model that clearly blocks its cell, so that I can read object clues straight off the board.

## Scope
**In:** generators for the objects in the manor and ski lodge object banks, in the object treatment chosen in P1 (PBI-010); an icon per object for the HUD legend.

**Out:** furniture (PBI-038, PBI-040).

## Acceptance criteria
- [ ] Its assets pass the deterministic checks (PBI-055), and its contact sheets pass the judge review and are approved by the owner (PBI-056), as in [visual asset testing](../../../conventions/visual-asset-testing.md).
- [ ] Every object in both themes' banks has a model and a legend icon.
- [ ] Every object reads as a named prop, also on top of the furniture it sits on, in silhouette and grayscale.
- [ ] Each object kind has a reference outline checked by `/lab`.

## Tasks
_Added at refinement._

## Technical notes
- New compared with plan.md, which had no clue objects ([ADR 0004](../../../decisions/0004-rules-sheet-supersedes-plan-rules.md)).

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft.
- 2026-12-21 — Updated for [ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md): furniture is standable or blocking, objects are props on blocking furniture, rules are predicates.
